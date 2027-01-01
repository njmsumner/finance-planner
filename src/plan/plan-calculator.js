import { DateUtils } from '../utils/date-utils.js';
import { PlannerUtils } from '../utils/planner-utils.js';
import { createResultsExport } from '../utils/results-export.js';
import { Utils } from '../utils/utils.js';

const DEFAULT_ACCOUNT_DATA = {
  account_name: '',
  balance: 0,
  save_rate: 0,
  interest_rate: 0,
};
const DEFAULT_LOAN_DATA = {
  loan_name: '',
  account_from: '',
  monthly_payment: 0,
  num_months: 0,
  loan_amount: 0,
};
const DEFAULT_PROPERTY_DATA = {
  enabled: true,
  property_name: '',
  property_value: 0,
  loan_amount: 0,
  monthly_payment: 0,
  interest_rate: 0,
  appreciation_rate: 0,
  monthly_overpayment: 0,
  cost: 0,
};

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function parsePlanInput(input) {
  const plan = typeof input === 'string' ? JSON.parse(input) : input;
  if (!isRecord(plan) || !isRecord(plan.user)) {
    throw new TypeError('A plan object with a user object is required.');
  }
  if (typeof plan.user.safe_name !== 'string' || plan.user.safe_name.trim() === '') {
    throw new TypeError('The plan must include a non-empty user.safe_name.');
  }
  return plan;
}

function parseCurrency(value) {
  if (value === undefined || value === null || value === '') return 0;
  const parsed = Number.parseInt(String(value).replaceAll(',', ''));
  if (!Number.isFinite(parsed)) throw new TypeError('Plan monetary and duration values must be numeric.');
  return parsed;
}

function parseRate(value) {
  if (value === undefined || value === null || value === '') return 0;
  const rate = Number.parseFloat(value);
  if (!Number.isFinite(rate)) throw new TypeError('Plan interest and appreciation rates must be numeric.');
  return rate;
}

function getEntityIds(plan, user, collection, prefix) {
  if (Array.isArray(user[collection])) return user[collection].map(String);
  return Object.keys(plan)
    .map((key) => {
      const match = new RegExp(new RegExp(String.raw`^${prefix}(\d+)$`)).exec(key);
      return match ? match[1] : null;
    })
    .filter((id) => id !== null)
    .sort((left, right) => Number(left) - Number(right));
}

function normalizeEntity(value, defaults, id, type, numericFields, rateFields = []) {
  const source = isRecord(value) ? value : {};
  const entity = { ...defaults, ...source, num: String(id), type };

  for (const field of numericFields) entity[field] = parseCurrency(source[field]);
  for (const field of rateFields) entity[field] = parseRate(source[field]);
  return entity;
}

function normalizePlan(plan) {
  const user = plan.user;
  const accountIds = getEntityIds(plan, user, 'accounts', 'account');
  const loanIds = getEntityIds(plan, user, 'loans', 'loan');
  const propertyIds = getEntityIds(plan, user, 'properties', 'property');
  const eventIds = Array.isArray(user.events) ? user.events.map(String) : [];

  const accounts = accountIds.map((id) =>
    normalizeEntity(
      plan[`account${id}`],
      DEFAULT_ACCOUNT_DATA,
      id,
      'account',
      ['balance', 'save_rate'],
      ['interest_rate'],
    ),
  );
  const loans = loanIds.map((id) =>
    normalizeEntity(plan[`loan${id}`], DEFAULT_LOAN_DATA, id, 'loan', ['monthly_payment', 'num_months', 'loan_amount']),
  );
  const properties = propertyIds.map((id) =>
    normalizeEntity(
      plan[`property${id}`],
      DEFAULT_PROPERTY_DATA,
      id,
      'property',
      ['property_value', 'loan_amount', 'monthly_payment', 'monthly_overpayment', 'cost'],
      ['interest_rate', 'appreciation_rate'],
    ),
  );

  const events = eventIds
    .map((id) => {
      const value = plan[`event${id}`];
      if (!isRecord(value)) return null;
      return {
        ...value,
        event_num: value.event_num ?? id,
        enabled: typeof value.enabled === 'boolean' ? value.enabled : true,
        complete: false,
      };
    })
    .filter(Boolean);
  const originalProperties = structuredClone(properties);
  const plannerUtils = PlannerUtils();

  for (const event of events) {
    plannerUtils.getEventWithDesc(event, accounts, properties, 'num');
    if (event.event_type === 'start_payment_plan') {
      const stopEvent = { ...event };
      stopEvent.event_num = 0 - (events.length + 1);
      stopEvent.event_type = 'stop_payment_plan';
      stopEvent.event_type_name = Utils().toTitleCase(stopEvent.event_type.replaceAll('_', ' '));
      const stopDate = DateUtils().monthsFromDate(event.event_date, event.num_months);
      stopEvent.event_date = DateUtils().formatDateForInput(DateUtils().parseDMY(stopDate));
      stopEvent.event_desc = plannerUtils.getEventWithDesc(stopEvent, accounts, properties, 'num').event_desc;
      stopEvent.complete = false;
      events.push(stopEvent);
    }
  }

  events.sort((left, right) => new Date(left.event_date) - new Date(right.event_date));

  const startDate = user.startdate || DateUtils().getNextMonth();
  const maxMonths = parseCurrency(user.max_months ?? 12);
  const maxYears = parseCurrency(user.max_years ?? 5);
  if (!Number.isInteger(maxMonths) || maxMonths < 0 || !Number.isInteger(maxYears) || maxYears < 0) {
    throw new RangeError('Plan durations must be non-negative whole numbers of months and years.');
  }
  if (typeof startDate !== 'string') throw new TypeError('The plan must include a valid user.startdate.');
  const parsedStartDate = new Date(startDate);
  if (Number.isNaN(parsedStartDate.getTime())) {
    throw new TypeError('The plan must include a valid user.startdate.');
  }
  for (const event of events) {
    if (typeof event.event_date !== 'string' || Number.isNaN(new Date(event.event_date).getTime())) {
      throw new TypeError('Every saved event must include a valid event_date.');
    }
  }

  return {
    user: { ...user, startdate: startDate },
    accounts,
    loans,
    properties,
    originalProperties,
    events,
    totalMonths: Math.max(maxMonths, maxYears * 12),
    displayMonths: maxMonths + 1,
    planName: user.scenario_name,
  };
}

function getMonthlyOccurrenceDate(eventDate, monthOffset) {
  const dateUtils = DateUtils();
  const eventDateAsLocalDate = dateUtils.parseYMD(eventDate);
  const occurrenceDate = dateUtils.monthsFromDate(eventDateAsLocalDate, monthOffset);
  return dateUtils.formatDateForInput(dateUtils.parseDMY(occurrenceDate));
}

function expandMonthlyCashPayments(events, startDate, totalMonths) {
  const dateUtils = DateUtils();
  const horizonEndDate = dateUtils.formatDateForInput(
    dateUtils.parseDMY(dateUtils.monthsFromDate(dateUtils.parseYMD(startDate), totalMonths)),
  );
  const expandedEvents = [];

  for (const event of events) {
    if (event.event_type !== 'cash_payment' || event.event_repeat_monthly !== true) {
      expandedEvents.push(event);
      continue;
    }

    for (let monthOffset = 0; ; monthOffset += 1) {
      const occurrenceDate = getMonthlyOccurrenceDate(event.event_date, monthOffset);
      if (occurrenceDate >= horizonEndDate) break;
      if (occurrenceDate < startDate) continue;

      expandedEvents.push({ ...event, event_date: occurrenceDate, complete: false });
    }
  }

  return expandedEvents.sort((left, right) => new Date(left.event_date) - new Date(right.event_date));
}

function transferCash(transferType, accountTo, account, amount) {
  if (transferType === 'keep') {
    accountTo.balance += account.balance - amount;
    account.balance = amount;
  } else {
    accountTo.balance += amount;
    account.balance -= amount;
  }
}

class PlanCalculation {
  constructor(planData) {
    this.events = expandMonthlyCashPayments(planData.events, planData.user.startdate, planData.totalMonths);
    this.propertiesToBuy = planData.originalProperties;
    this.monthlyResults = [];
    this.user = planData.user;
    this.planData = planData;
    this.eventProcessConfig = this.getEventProcessConfig();
  }

  addMessage(data, msgType, messageText, messageDate) {
    if (messageDate) {
      const date = DateUtils().parseYMD(messageDate);
      messageDate = DateUtils().formatDateLocale(date);
    } else {
      messageDate = data.newDate;
    }

    const message = {
      num: data.all_messages.length,
      msgType,
      msg: messageText,
      msgdate: messageDate,
    };
    if (msgType === 'event' || !data.all_messages.includes(messageText)) {
      data.messages.push(message);
      data.all_messages.push(messageText);
    }
    if (msgType === 'error' && data.failedMsg === '') data.failedMsg = messageText;
  }

  endMortgage(account, property) {
    account.balance -= property.loan_amount;
    account.save_rate += property.monthly_payment;
    property.loan_amount = 0;
    property.monthly_payment = 0;
    property.interest_rate = 0;
    property.interest_month = 0;
    property.repayment_month = 0;
    if (property.monthly_overpayment > 0) account.save_rate += property.monthly_overpayment;
    property.monthly_overpayment = 0;
  }

  getEventProcessConfig() {
    return {
      target_total_balance: {
        process: (data, event, totalBalance, amount) => {
          if (!Number.isFinite(amount) || amount <= 0) {
            this.addMessage(data, 'error', 'Target Total Balance amount must be greater than 0', event.event_date);
            return false;
          }
          this.addMessage(
            data,
            totalBalance <= amount ? 'error' : 'info',
            PlannerUtils().getEventName(event),
            event.event_date,
          );
          return false;
        },
      },
      target_total: {
        process: (data, event, _totalBalance, amount) => {
          if (!Number.isFinite(amount) || amount <= 0) {
            this.addMessage(data, 'error', 'Target Total amount must be greater than 0', event.event_date);
            return false;
          }
          this.addMessage(
            data,
            this.getTotalWealth(data) <= amount ? 'error' : 'info',
            PlannerUtils().getEventName(event),
            event.event_date,
          );
          return false;
        },
      },
      target_property_own: {
        process: (data, event, _totalBalance, _amount, _accountTo, _accountFrom, property) => {
          const status = property.loan_amount > 0 ? 'error' : 'info';
          this.addMessage(data, status, event.event_type_name + ' ' + property.property_name, event.event_date);
          return false;
        },
      },
      cash_payment: {
        process: (_data, _event, _totalBalance, amount, _accountTo, accountFrom) => {
          if (accountFrom) accountFrom.balance -= amount;
        },
      },
      cash_receipt: {
        process: (_data, _event, _totalBalance, amount, accountTo) => {
          if (accountTo) accountTo.balance += amount;
        },
      },
      cash_transfer: {
        process: (data, event, _totalBalance, amount, accountTo, accountFrom) => {
          const accountToId = event.event_account_to;
          if (event.event_account_from === 'All') {
            for (const account of data.accounts) {
              if (Number.parseInt(account.num) !== Number.parseInt(accountToId)) {
                transferCash(event.event_transfer_type, accountTo, account, amount);
              }
            }
          } else {
            transferCash(event.event_transfer_type, accountTo, accountFrom, amount);
          }
        },
      },
      change_save_rate: {
        process: (_data, _event, _totalBalance, amount, accountTo) => {
          if (accountTo) accountTo.save_rate += amount;
        },
      },
      start_payment_plan: {
        process: (_data, _event, _totalBalance, amount, _accountTo, accountFrom) => {
          if (accountFrom) accountFrom.save_rate -= amount;
        },
      },
      stop_payment_plan: {
        process: (_data, _event, _totalBalance, amount, _accountTo, accountFrom) => {
          if (accountFrom) accountFrom.save_rate += amount;
        },
      },
      remortgage: {
        process: (data, event, _totalBalance, _amount, accountTo, _accountFrom, property) => {
          if (!property.enabled) {
            this.addMessage(data, 'error', 'Property not yet purchased ' + event.event_desc);
          } else if (property.loan_amount <= 0) {
            this.addMessage(data, 'error', 'Mortgage already settled ' + event.event_desc);
          } else {
            const previousPayment = property.monthly_payment;
            property.monthly_payment = Number.parseInt(
              Utils().PMT(
                event.event_interest / 1200,
                12 * Number.parseInt(event.num_years),
                Number.parseInt(property.loan_amount),
                0,
                0,
              ),
            );
            property.interest_rate = event.event_interest;
            accountTo.save_rate += previousPayment - property.monthly_payment;
          }
        },
      },
      overpayment: {
        process: (data, event, _totalBalance, amount, _accountTo, accountFrom, property) => {
          if (!property.enabled) {
            this.addMessage(data, 'error', 'Property not yet purchased ' + event.event_desc);
          } else if (property.loan_amount <= 0) {
            this.addMessage(data, 'error', 'Mortgage already settled ' + event.event_desc);
          } else if (property.loan_amount < amount) {
            this.addMessage(data, 'error', 'Overpayment exceeds loan amount ' + event.event_desc);
          } else {
            accountFrom.balance -= amount;
            property.loan_amount -= amount;
          }
        },
      },
      overpayment_plan: {
        process: (data, event, _totalBalance, amount, _accountTo, accountFrom, property) => {
          if (!property.enabled) {
            this.addMessage(data, 'error', 'Property not yet purchased ' + event.event_desc);
          } else if (property.loan_amount <= 0) {
            this.addMessage(data, 'error', 'Mortgage already settled ' + event.event_desc);
          } else if (property.loan_amount < amount) {
            this.addMessage(data, 'error', 'Overpayment exceeds loan amount ' + event.event_desc);
          } else {
            const previousOverpayment = property.monthly_overpayment || 0;
            accountFrom.save_rate -= amount - previousOverpayment;
            property.monthly_overpayment = amount;
          }
        },
      },
      settle_mortgage: {
        process: (data, event, _totalBalance, _amount, _accountTo, accountFrom, property) => {
          if (!property.enabled) {
            this.addMessage(data, 'error', 'Property not yet purchased ' + event.event_desc);
          } else if (property.loan_amount <= 0) {
            this.addMessage(data, 'error', 'Mortgage already settled ' + event.event_desc);
          } else {
            this.endMortgage(accountFrom, property);
          }
        },
      },
      revalue_property: {
        process: (data, event, _totalBalance, amount, _accountTo, _accountFrom, property) => {
          if (!property.enabled) {
            this.addMessage(data, 'error', 'Property not yet purchased ' + event.event_desc);
          } else {
            const previousValue = property.property_value;
            property.property_value = amount;
            property.value_increase = property.property_value - previousValue;
            property.equity = property.property_value - Math.max(property.loan_amount, 0);
          }
        },
      },
      sell_property: {
        process: (data, event, _totalBalance, _amount, accountTo, accountFrom, property) => {
          if (!property.enabled) {
            this.addMessage(data, 'error', 'Property not yet purchased ' + event.event_desc);
          } else if (property.property_value <= 0) {
            this.addMessage(data, 'error', 'Property already sold ' + event.event_desc);
          } else {
            accountTo.balance += Number.parseInt(event.event_amount);
            property.property_value = 0;
            property.value_increase = 0;
            property.loan_amount = 0;
            property.monthly_payment = 0;
            property.interest_rate = 0;
            property.interest_month = 0;
            property.repayment_month = 0;
            property.equity = 0;
            accountTo.save_rate -= property.rent_value;
            property.rent_value = 0;
            this.endMortgage(accountFrom, property);
          }
        },
      },
      let_property: {
        process: (data, event, _totalBalance, amount, accountTo, _accountFrom, property) => {
          if (!property.enabled) {
            this.addMessage(data, 'error', 'Property not yet purchased ' + event.event_desc);
          } else if (property.property_value <= 0) {
            this.addMessage(data, 'error', 'Property not owned ' + event.event_desc);
          } else if (amount === 0) {
            this.addMessage(data, 'error', 'Rent value not set ' + event.event_desc);
          } else if (property.rent_value) {
            this.addMessage(data, 'error', 'Property already let ' + event.event_desc);
          } else {
            property.rent_value = amount;
            accountTo.save_rate += amount;
          }
        },
      },
      let_property_stop: {
        process: (data, event, _totalBalance, _amount, accountTo, _accountFrom, property) => {
          if (!property.enabled) {
            this.addMessage(data, 'error', 'Property not yet purchased ' + event.event_desc);
          } else if (property.property_value <= 0) {
            this.addMessage(data, 'error', 'Property not owned ' + event.event_desc);
          } else {
            property.rent_value = 0;
            accountTo.save_rate -= property.rent_value;
          }
        },
      },
      buy_property: {
        process: (data, event, _totalBalance, amount, _accountTo, accountFrom, property) => {
          if (property.enabled) {
            this.addMessage(data, 'error', 'Property already purchased ' + event.event_desc);
          } else if (accountFrom.balance < amount) {
            this.addMessage(data, 'error', 'Not enough funds to buy property ' + event.event_desc);
          } else {
            const propertyToBuy = this.propertiesToBuy[Number(event.event_property) - 1];
            if (propertyToBuy) {
              property = { ...property, ...propertyToBuy, enabled: true };
              data.properties[Number(event.event_property) - 1] = property;
              accountFrom.balance -= property.property_value - property.loan_amount;
              accountFrom.save_rate -= property.monthly_payment;
            }
          }
        },
      },
    };
  }

  processEvent(data, event) {
    const currentDate = DateUtils().parseDMY(data.newDate);
    if (event.enabled && !event.complete) {
      const eventDate = new Date(event.event_date);
      if (DateUtils().daysDiff(currentDate, eventDate) < 0) {
        const accountTo = Utils().findObjectWithKey(data.accounts, 'num', event.event_account_to);
        const accountFrom = Utils().findObjectWithKey(data.accounts, 'num', event.event_account_from);
        const property = Utils().findObjectWithKey(data.properties, 'num', event.event_property);
        const amount = Utils().parseNumber(event.event_amount);
        let showEventMessage = true;
        const config = this.eventProcessConfig[event.event_type];
        if (config) {
          const totalBalance = this.addAllValues(data.accounts, 'balance');
          if (config.process(data, event, totalBalance, amount, accountTo, accountFrom, property) === false) {
            showEventMessage = false;
          }
        }
        if (showEventMessage) this.addMessage(data, 'event', PlannerUtils().getEventName(event), event.event_date);
        event.complete = true;
      }
    }
    return data;
  }

  addAllValues(items, key) {
    return items.reduce((total, item) => total + Number.parseInt(item[key]), 0);
  }

  getTotalWealth(data) {
    const totalBalance = this.addAllValues(data.accounts, 'balance');
    const totalEquity = data.properties.reduce(
      (total, property) => total + (property.enabled ? property.property_value - property.loan_amount : 0),
      0,
    );
    const totalDebt = this.addAllValues(data.loans, 'loan_amount');
    return totalBalance + totalEquity - totalDebt;
  }

  processLoan(data, counter, index) {
    const loan = data.loans[index];
    const loanName = PlannerUtils().getItemName(loan);
    if (counter > 0 && loan.loan_amount > 0) loan.loan_amount -= loan.monthly_payment;
    if (loan.loan_amount <= 0 && !loan.loan_complete) {
      const account = Utils().findObjectWithKey(data.accounts, 'num', loan.account_from);
      if (account) {
        account.balance -= loan.loan_amount;
        account.save_rate += loan.monthly_payment;
      } else {
        this.addMessage(data, 'error', 'Could not find account for loan ' + loanName);
      }
      loan.monthly_payment = 0;
      loan.loan_amount = 0;
      this.addMessage(data, 'info', 'Loan Complete ' + loanName);
      loan.loan_complete = true;
    }
  }

  calculatePropertyValueIncrease(property) {
    property.value_increase = Number.parseInt(
      Utils().monthlyIncrease(property.property_value, property.appreciation_rate),
    );
    return PlannerUtils().getLoanRates(property);
  }

  calculatePropertyLoanToValue(property) {
    if (!property.property_value || !property.loan_amount) {
      property.ltv = 0;
      return;
    }

    property.ltv = Number.parseInt(
      (100 * Number.parseInt(property.loan_amount)) / Number.parseInt(property.property_value),
    );
  }

  applyPropertyMortgagePayment(data, property, counter, propertyName) {
    property.property_value += property.value_increase;
    property.cost = property.interest_month - property.value_increase - property.rent_value;
    if (property.loan_amount > 0) {
      property.loan_amount -= property.repayment_month;
      if (property.monthly_overpayment > 0) property.loan_amount -= property.monthly_overpayment;
    }
    if (property.loan_amount <= 0) {
      this.completePropertyMortgage(data, property, counter, propertyName);
    }
  }

  completePropertyMortgage(data, property, counter, propertyName) {
    if (property.monthly_payment > 0) {
      const account = Utils().getFirstItem(data.accounts);
      if (account) this.endMortgage(account, property);
      else this.addMessage(data, 'error', 'No account associated with property ' + propertyName);
    }
    if (!property.months_to_0) property.months_to_0 = counter;
    this.addMessage(data, 'info', 'Mortgage Complete ' + propertyName);
  }

  clearUnpurchasedProperty(property) {
    property.property_value = 0;
    property.value_increase = 0;
    property.loan_amount = 0;
    property.monthly_payment = 0;
    property.interest_rate = 0;
    property.interest_month = 0;
    property.repayment_month = 0;
    property.equity = 0;
    property.ltv = 0;
  }

  addPropertyTotals(data, property) {
    property.equity = property.property_value - property.loan_amount;
    data.total_value += property.property_value;
    data.total_equity += property.equity;
    data.total_repayment_month += property.repayment_month;
  }

  processProperty(data, counter, index) {
    const property = data.properties[index];
    const propertyName = PlannerUtils().getItemName(property);
    if (counter === 0) property.rent_value = 0;
    if (property.enabled) {
      this.calculatePropertyValueIncrease(property);
      if (counter > 0) this.applyPropertyMortgagePayment(data, property, counter, propertyName);
    }

    this.calculatePropertyLoanToValue(property);
    if (counter === 0 && !property.enabled) {
      this.clearUnpurchasedProperty(property);
      return;
    }
    this.addPropertyTotals(data, property);
  }

  applyEvents(data) {
    data.total_balance = this.addAllValues(data.accounts, 'balance');
    for (const event of this.events) data = this.processEvent(data, event);
    return data;
  }

  processMonth(previousData, _counter) {
    const data = structuredClone(previousData);
    data.counter++;
    data.messages = [];
    data.newDate = DateUtils().monthsFromDate(data.user.startdate, data.counter);
    this.applyEvents(data);

    data.monthly_contribution = 0;
    for (const account of data.accounts) {
      if (data.counter > 0) {
        data.monthly_contribution += account.save_rate;
        account.balance += account.save_rate;
        account.balance += Utils().monthlyIncrease(account.balance, account.interest_rate);
      }
    }

    const previousTotal = data.total;
    data.total_balance = 0;
    data.total_save = 0;
    data.total_debt = 0;
    data.total_value = 0;
    data.total_equity = 0;
    data.total_repayment_month = 0;
    data.total = 0;
    data.gain_month = 0;

    for (let index = 0; index < data.loans.length; index++) this.processLoan(data, data.counter, index);
    for (let index = 0; index < data.properties.length; index++) this.processProperty(data, data.counter, index);

    data.total_balance = this.addAllValues(data.accounts, 'balance');
    data.total_save = this.addAllValues(data.accounts, 'save_rate');
    data.total_debt = this.addAllValues(data.loans, 'loan_amount');
    data.total = data.total_balance + data.total_equity - data.total_debt;
    const previousBalance = this.monthlyResults.at(-1)?.total_balance ?? data.total_balance;
    data.balance_growth = data.total_balance - previousBalance - (data.monthly_contribution || 0);
    data.gain_month =
      previousTotal === undefined ? data.total_save + data.total_repayment_month : data.total - previousTotal;
    data.minBalance = data.minBalance === 0 ? data.total_balance : Math.min(data.minBalance, data.total_balance);

    for (const account of data.accounts) {
      if (account.balance < 0) this.addMessage(data, 'error', 'Overdrawn ' + PlannerUtils().getItemName(account));
    }
    for (const property of data.properties) {
      if (property.loan_amount > 0 && property.loan_amount <= data.total_balance && property.enabled) {
        this.addMessage(data, 'info', 'Could Settle Mortgage ' + PlannerUtils().getItemName(property));
      }
    }

    this.monthlyResults[data.counter] = structuredClone(data);
    return data;
  }

  run(monthLimit = this.planData.totalMonths) {
    let data = {
      counter: -1,
      accounts: structuredClone(this.planData.accounts),
      loans: structuredClone(this.planData.loans),
      properties: structuredClone(this.planData.properties),
      user: this.user,
      failedMsg: '',
      all_messages: [],
      yearly_messages: [],
      minBalance: 0,
    };
    for (let month = 0; month <= monthLimit; month++) data = this.processMonth(data, month);
    return this.monthlyResults;
  }
}

function calculateDetailed(input, monthLimit) {
  const planData = normalizePlan(parsePlanInput(input));
  const totalMonths = monthLimit ?? planData.totalMonths;
  if (!Number.isInteger(totalMonths) || totalMonths < 0) {
    throw new RangeError('monthLimit must be a non-negative integer.');
  }
  const calculation = new PlanCalculation(planData);
  const monthlyData = calculation.run(totalMonths);
  const results = createResultsExport({
    planName: planData.planName,
    dataStart: monthlyData[0],
    dataEnd: monthlyData.at(-1),
    monthlyResults: monthlyData,
  });

  return {
    results,
    monthlyData,
    displayMonths: planData.displayMonths,
    totalMonths: monthlyData.at(-1).counter,
  };
}

/** Calculate one saved-plan JSON object and return the versioned results JSON. */
export function calculatePlan(input) {
  return calculateDetailed(input).results;
}

/** Shared UI entry point exposing raw monthly data alongside the public JSON shape. */
export function calculatePlanWithDetails(input, monthLimit) {
  return calculateDetailed(input, monthLimit);
}
