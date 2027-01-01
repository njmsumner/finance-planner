import React from 'react';

import { calculatePlanWithDetails } from '../../plan/plan-calculator.js';
import { DateUtils } from '../../utils/date-utils.js';
import { PlannerUtils } from '../../utils/planner-utils.js';
import { PopupUtils } from '../../utils/popup-utils.js';
import { requestConfirmation } from '../../utils/confirmation.js';
import { createResultsExport } from '../../utils/results-export.js';
import { Utils } from '../../utils/utils.js';
import Card from '../ui/Card';
import DataValue from '../ui/DataValue';
import Account from './Account';
import Loan from './Loan';
import classes from './Planner.module.css';
import Property from './Property';

const LAST_ACCOUNT_ERROR = 'At least one account is needed to continue';
const ACCOUNT_IN_USE_ERROR = (count) => `Account is used by ${count} events`;

const DEFAULT_PLAN_ENTITIES = {
  account1: {
    account_name: 'Current Account',
    balance: '0',
    save_rate: '0',
    interest_rate: '0',
  },
  account2: {
    account_name: 'Savings Account',
    balance: '0',
    save_rate: '0',
    interest_rate: '0',
  },
  loan1: {
    loan_name: 'Loan',
    account_from: '1',
    monthly_payment: '0',
    num_months: '0',
    loan_amount: '0',
  },
  property1: {
    enabled: true,
    property_name: 'Property',
    property_value: '0',
    loan_amount: '0',
    monthly_payment: '0',
    interest_rate: '0',
    appreciation_rate: '0',
    monthly_overpayment: 0,
    cost: 0,
  },
};

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return entities[character];
  });
}

class PlannerForm extends React.Component {
  eventData = [];
  defaultState = {};
  calcData = [];
  newData = {};
  max_months = 0;
  total_months = 0;
  loaded = false;

  fieldNames = {
    newDate: 'Date',
    counter: 'Month',
    messages: 'Events',
    total_save: 'Total Save',
    balance_growth: 'Balance Growth',
    total_balance: 'Total Balance',
    total_debt: 'Total Debt',
    total: 'Total',
    gain_month: 'Month Gain',
    gain_final: 'Final Gain',
  };

  constructor(props) {
    super(props);

    this.onChangeStored = this.onChangeStored.bind(this);

    this.defaultState = {
      startdate: DateUtils().getNextMonth(),
      max_months: 12,
      max_years: 5,
      accounts: [1],
      loans: [],
      properties: [],
      events: [],
      scenario_name: '',
      safe_name: '',
      description: '',
      accountError: '',
      step: 'step1',
    };

    this.state = { ...this.defaultState, accounts: [] };
  }

  // React Life Cycle
  componentDidMount() {
    if (localStorage.getItem('user')) {
      const userData = JSON.parse(localStorage.getItem('user'));
      if (!userData.accounts) userData.accounts = [];
      if (!userData.properties) userData.properties = [];
      if (!userData.events) userData.events = [];
      userData.step = 'step1';

      this.setState({ ...userData });
    } else {
      this.initializeDefaultPlan();
    }

    // load event data
    const sorted = this.resetEventData();
    this.setState({ events: sorted });

    this.props.setModified(null);

    this.useTimerForStats();

    Utils().enableEditDateFields();
  }

  componentDidUpdate = (_prevProps, prevState) => {
    if (prevState !== this.state) {
      const user = { ...this.state };
      delete user.accountError;
      user.total_months = this.total_months;
      localStorage.setItem('user', JSON.stringify(user));

      this.loaded = true;
      if (this.state.step === 'step2') {
        if (this.state.scenario_name === prevState.scenario_name) {
          this.updateStats('componentDidUpdate');
        } else {
          this.updateBtns();
        }
      }
    }
  };

  setDefState = () => {
    this.setState({ ...this.defaultState });
  };

  initializeDefaultPlan = () => {
    Object.entries(DEFAULT_PLAN_ENTITIES).forEach(([key, value]) => {
      localStorage.setItem(key, JSON.stringify(value));
    });

    this.setState({
      ...this.defaultState,
      accounts: [1, 2],
      loans: [1],
      properties: [1],
      scenario_name: 'Default Plan',
      safe_name: 'DefaultPlan',
      description: 'Starter plan. Enter your own balances and financial details.',
    });
  };

  useTimerForStats = (resetAccounts) => {
    const timerForStats = setTimeout(() => {
      this.loaded = true;
      if (resetAccounts) {
        this.addAccount();
      } else {
        this.updateStats('useTimerForStats');
      }
    }, 50);
    return () => clearTimeout(timerForStats);
  };

  // Form Events

  onChangeStored(e) {
    this.setState({ [e.target.dataset.id]: e.target.value });

    if (e.target.dataset.id === 'scenario_name') {
      this.setSafeName(e.target.value);
    }
  }

  submitHandler = (e) => {
    e.preventDefault();

    const action = e.nativeEvent.submitter.dataset.action;
    if (action === 'results' || action === 'calculate') {
      const showResults = action === 'results';
      this.startCalc(false, showResults);
    } else if (action === 'advanced') {
      this.props.togglePaneAdvanced();
    } else if (action === 'step1') {
      this.gotoStep1();
    } else if (action === 'step2') {
      this.gotoStep2();
    } else {
      console.log(action);
    }
  };

  formChangeHandler = (e) => {
    if (this.state.step === 'step1') {
      if (e.target.dataset.id !== 'scenario_name') {
        this.useTimerForStats();
      }
    }

    PlannerUtils().deleteStorageItem('data_start');
    PlannerUtils().deleteStorageItem('data_end');
    PlannerUtils().deleteStorageItem('results_html');
    PlannerUtils().deleteStorageItem('results_json');
    this.props.setModified(true);
  };

  updateBtns() {
    // which btns are enabled?
    const account1 = this.state.accounts.length > 0;
    const name = this.state.scenario_name !== '';
    const btns = document.querySelectorAll('button[data-requires]');
    btns.forEach(function (elem) {
      const requires = elem.dataset.requires;
      if (requires === 'account1') {
        elem.disabled = !account1;
      } else if (requires === 'name') {
        elem.disabled = !name;
      }
    });
  }

  updateStats(_trigger) {
    // clr the input fields
    const elems = document.querySelectorAll('input[data-type="info"]');
    elems.forEach(function (elem) {
      elem.value = '';
    });

    this.updateBtns();

    // remove any warnings
    PlannerUtils().clearWarnings();

    const summary = this.state.step === 'step1';
    this.startCalc(summary);
  }

  gotoStep1 = () => {
    this.setState({ step: 'step1' });

    this.resetEventData();
    this.props.setModified(null);

    this.useTimerForStats();
  };

  gotoStep2 = () => {
    this.setState({ step: 'step2' });

    this.resetEventData();
  };

  openPopup = (e) => {
    PopupUtils().openPopup(e.target.dataset.help);
  };

  newScenario = () => {
    PlannerUtils().cleanStorage();

    this.setDefState();
    this.setState({ step: 'step0', accounts: [] });
    this.gotoStep1();
    this.useTimerForStats(true);
  };

  setSafeName = (name) => {
    const safe_name = name.replace(/\W/g, '');
    this.setState({ safe_name: safe_name });
  };

  addAccount = () => {
    // State change will cause component re-render
    this.addItem('accounts');
  };

  removeAccount = (e) => {
    const key = e.target.dataset.id;

    if (this.state.accounts.length === 1) {
      this.setState({ accountError: LAST_ACCOUNT_ERROR });
      return;
    }

    const count = this.isAccountUsedByEvents(key);
    if (count > 0) {
      this.setState({ accountError: ACCOUNT_IN_USE_ERROR(count) });
      return;
    }

    this.setState({ accountError: '' });
    this.removeItem('accounts', 'account', key);
  };

  isAccountUsedByEvents = (key) => {
    let count = 0;

    for (const event of this.eventData.values()) {
      const account_id = PlannerUtils().getAffected(event, 'account');
      if (Number.parseInt(account_id) === Number.parseInt(key)) {
        count++;
      }
    }

    return count;
  };

  addLoan = () => {
    // State change will cause component re-render
    this.addItem('loans');
  };

  removeLoan = (e) => {
    const key = e.target.dataset.id;
    this.removeItem('loans', 'loan', key);
  };

  addProperty = () => {
    // State change will cause component re-render
    this.addItem('properties');
  };

  removeProperty = (e) => {
    const key = e.target.dataset.id;
    this.removeItem('properties', 'property', key);
  };

  addItem = (itemsList) => {
    // State change will cause component re-render
    this.setState(
      (prevState) => {
        const items = [...prevState[itemsList]];
        const new_key = items.length ? 1 + Math.max(...items) : 1;
        items.push(new_key);
        return { [itemsList]: items };
      },
      () => {
        this.props.setModified(true);
        this.useTimerForStats();
      },
    );
  };

  removeItem = async (itemsList, itemType, key) => {
    const entityName = Utils().toTitleCase(itemType);
    const confirmed = await requestConfirmation({
      title: `Delete ${entityName.toLowerCase()}?`,
      message: `Permanently delete this ${entityName.toLowerCase()}?`,
      confirmLabel: `Delete ${entityName.toLowerCase()}`,
    });
    if (!confirmed) return;

    // delete stored
    PlannerUtils().deleteStorageItem(itemType + key);

    // remove from array
    this.setState(
      (prevState) => {
        let items = prevState[itemsList];
        items = Utils().removeNumericKey(items, key);
        return { [itemsList]: items };
      },
      () => {
        this.props.setModified(true);
        this.useTimerForStats();
      },
    );
  };

  resetEventData = () => {
    this.eventData = PlannerUtils().loadEventData(true);

    if (this.newData.accounts) {
      for (let event of this.eventData.values()) {
        PlannerUtils().getEventWithDesc(event, this.newData.accounts, this.newData.properties, 'num');
      }
    }

    let sorted = this.eventData.map(({ event_num }) => event_num);
    return sorted;
  };

  getPanelData = (vals, name) => {
    const panelData = [];

    for (const value of vals) {
      const panel = document.querySelector('#form1 div[data-id=' + name + value + ']');
      panelData.push(this.getPanelInputs(panel));
    }

    return panelData;
  };

  getPanelInputs = (panel) => {
    const tmpData = {};
    if (!panel) return tmpData;

    const dataId = panel.dataset.id;
    const itemType = dataId.replace(/[^a-z]/g, '');
    let num = dataId.replace(/[^0-9-.]/g, '');
    tmpData.num = num;
    tmpData.type = itemType;

    const elems = panel.querySelectorAll('input[data-id], select[data-id]');
    for (let i = 0, len = elems.length; i < len; i++) {
      const elem = elems[i];
      tmpData[elem.dataset.id] = this.getInputValue(elem);
    }

    return tmpData;
  };

  getInputValue = (el) => {
    let val = el.value;

    if (el.type === 'checkbox') {
      val = el.checked;
    }

    const datatype = el.dataset.type;
    switch (datatype) {
      case 'currency':
        if (val !== '') {
          val = Number.parseInt(val.replaceAll(',', ''));
        }
        break;
      case 'percent':
        if (val !== '') {
          val = Number.parseFloat(val);
        }
        break;
      default:
        break;
    }

    return val;
  };

  getCalcDataFromForm = () => {
    let newData = { counter: -1 };
    newData.accounts = this.getPanelData(this.state.accounts.values(), 'account');
    newData.loans = this.getPanelData(this.state.loans.values(), 'loan');
    newData.properties = this.getPanelData(this.state.properties.values(), 'property');
    newData.failedMsg = '';
    newData.all_messages = [];
    newData.yearly_messages = [];
    newData.minBalance = 0;

    this.newData = { ...newData };
    return { ...newData };
  };

  startCalc = (summary, showResults) => {
    if (!this.loaded) return;

    let planUser;
    if (this.state.step === 'step1') {
      this.getCalcDataFromForm();
      planUser = { ...this.state, startdate: '2020-01-01' };

      PlannerUtils().setDataValEx('total_accounts', this.state.accounts.length);
      PlannerUtils().setDataValEx('total_loans', this.state.loans.length);
      PlannerUtils().setDataValEx('total_properties', this.state.properties.length);
    } else {
      this.resetEventData();

      const panelMain = document.querySelector('#form1 div[data-id=main]');
      planUser = { ...this.state, ...this.getPanelInputs(panelMain) };

      this.max_months = planUser.max_months ? Number.parseInt(planUser.max_months) : 0;
      const maxYears = planUser.max_years ? Number.parseInt(planUser.max_years) : 0;
      this.total_months = Math.max(this.max_months, maxYears * 12);

      if (this.state.step === 'step2') {
        PlannerUtils().setDataValEx('total_months', this.total_months);
        PlannerUtils().setDataValEx('enddate', DateUtils().monthsFromDate(planUser.startdate, this.total_months));
      }
    }

    const plan = {
      user: {
        ...planUser,
        safe_name: planUser.safe_name || 'current_plan',
        accounts: this.newData.accounts.map(({ num }) => num),
        loans: this.newData.loans.map(({ num }) => num),
        properties: this.newData.properties.map(({ num }) => num),
      },
    };
    const persistedEvents = this.eventData.filter((event) => Number(event.event_num) >= 0);
    plan.user.events = persistedEvents.map(({ event_num }) => event_num);

    for (const [prefix, records] of [
      ['account', this.newData.accounts],
      ['loan', this.newData.loans],
      ['property', this.newData.properties],
    ]) {
      for (const record of records) plan[`${prefix}${record.num}`] = record;
    }
    for (const event of persistedEvents) plan[`event${event.event_num}`] = event;

    const calculation = calculatePlanWithDetails(plan, summary ? 0 : undefined);
    this.calcData = calculation.monthlyData;
    this.total_months = calculation.totalMonths;
    this.max_months = calculation.displayMonths;

    if (summary) {
      const startData = this.calcData[0];
      for (const field of ['total_balance', 'total_save', 'total_debt', 'total_value', 'total_equity']) {
        PlannerUtils().setDataVal(startData, field);
      }
      PlannerUtils().setDataValEx('start_total', Utils().formatNumber(startData.total));
      return;
    }

    this.showCalc(showResults, calculation.results);
  };

  getAllMessages = () => {
    let all_messages = [];

    for (const element of this.calcData) {
      const data = element;
      all_messages = all_messages.concat(data.messages);
    }

    return all_messages;
  };

  showCalc = (showResults, calculatedExport) => {
    const data_start = this.calcData[0];
    const data_end = this.calcData.at(-1);

    localStorage.setItem('data_start', JSON.stringify(data_start));
    localStorage.setItem('data_end', JSON.stringify(data_end));

    const failedMsg = data_end.failedMsg;
    const final_total = data_end.total;
    const gain_equity = data_end.total_equity - data_start.total_equity;
    const gain_cash = data_end.total_balance - data_start.total_balance;
    const gain_total = data_end.total - data_start.total;
    const resultsExport =
      calculatedExport ??
      createResultsExport({
        planName: this.state.scenario_name,
        dataStart: data_start,
        dataEnd: data_end,
        monthlyResults: this.calcData,
      });
    try {
      localStorage.setItem('results_json', JSON.stringify(resultsExport));
    } catch (error) {
      console.warn('Could not store structured calculation results; JSON export is unavailable.', error);
    }

    let gain_month = 0;
    if (data_end.counter > 0) {
      gain_month = Number.parseInt(gain_total / data_end.counter);
    }

    // save config
    if (this.state.scenario_name !== '') {
      const resultData = {
        data_start,
        data_end,
        months: data_end.counter,
        failedMsg,
        final_total,
        gain_cash,
        gain_equity,
        gain_total,
        gain_month,
      };
      this.saveConfig(resultData);
      this.props.setModified(false);
    }

    // create table html
    const tbl = this.createTable();
    localStorage.setItem('results_html', tbl);

    let success_desc = '';
    if (showResults) {
      success_desc = failedMsg === '' ? 'Success' : 'Failed: ' + failedMsg;
      PlannerUtils().setStatusText(success_desc);

      this.props.togglePaneResults(tbl);
    } else {
      PlannerUtils().setDataValEx('final_total', Utils().formatNumber(final_total));
      PlannerUtils().setDataValEx('gain_cash', Utils().formatNumber(gain_cash));
      PlannerUtils().setDataValEx('gain_equity', Utils().formatNumber(gain_equity));
      PlannerUtils().setDataValEx('gain_total', Utils().formatNumber(gain_total));
      PlannerUtils().setDataValEx('gain_month', Utils().formatNumber(gain_month));
      PlannerUtils().setDataValEx('gain_final', Utils().formatNumber(data_end.gain_month));

      success_desc = failedMsg === '' ? 'Success' : 'Failed';
      PlannerUtils().setDataValEx('success', success_desc);

      if (failedMsg !== '') {
        PlannerUtils().addWarning('result_message', failedMsg);
      }

      this.forceUpdate();
    }
  };

  saveConfig = (resultData) => {
    const jsonData = {};

    const userData = JSON.parse(localStorage.getItem('user'));
    jsonData.user = userData;
    jsonData.result_data = resultData;

    PlannerUtils().appendConfigItem(this.state.accounts, 'account', jsonData);
    PlannerUtils().appendConfigItem(this.state.loans, 'loan', jsonData);
    PlannerUtils().appendConfigItem(this.state.properties, 'property', jsonData);

    // events
    for (const event of this.eventData.values()) {
      const eventData = JSON.parse(localStorage.getItem('event' + event.event_num));
      jsonData['event' + event.event_num] = eventData;

      if (!jsonData.user.events.includes(event.event_num)) {
        jsonData.user.events.push(event.event_num);
      }
    }

    localStorage.setItem('cfg_' + userData.safe_name, JSON.stringify(jsonData));
  };

  createHdr = (id, desc) => {
    return this.createRow(null, 0, id, desc, 'divider', 'th');
  };

  // helper: include month if within max months or at year boundary
  shouldIncludeMonth = (month) => {
    return month < this.max_months || month % 12 === 0;
  };

  // helper: handle yearly message aggregation after max_months
  prepareMessageAggregation = (data, month, id, agg) => {
    if (id !== 'messages') return data;

    agg.haveMsgs = true;

    if (month >= this.max_months) {
      if (month % 12 === 0) {
        data.messages = data.messages.concat(agg.yearly_messages);
        agg.yearly_messages = [];
      } else {
        agg.yearly_messages = agg.yearly_messages.concat(data.messages);
      }
    }
    return data;
  };

  // helper: get value for current cell (top-level vs keyed list)
  getValueForCell = (data, key, i, id) => {
    if (!key) return data[id];
    const obj = Utils().findObjectWithKey(data[key], 'num', i);
    return obj ? obj[id] : undefined;
  };

  // helper: build all cells for a row
  buildRowCells = (key, i, id, tag, className, agg) => {
    let row = '';
    for (let month = 0; month < this.calcData.length; month++) {
      let data = structuredClone(this.calcData[month]);

      data = this.prepareMessageAggregation(data, month, id, agg);

      if (this.shouldIncludeMonth(month)) {
        const val = this.getValueForCell(data, key, i, id);
        row += this.createCell(data, tag, id, val, month, className);
      }
    }
    return row;
  };

  // refactored: createRow
  createRow = (key, i, id, desc, className, tag) => {
    if (!desc) desc = this.fieldNames[id];
    if (!className) className = '';

    const agg = { yearly_messages: [], haveMsgs: false };
    const row = this.buildRowCells(key, i, id, tag, className, agg);

    let html = '';
    if (id !== 'messages' || agg.haveMsgs) {
      html = '<tr class="' + className + '">';
      html += '<th class="' + className + ' line">' + desc + '</th>';
      html += row;
      html += '</tr>';
    }
    return html;
  };

  createCell = (data, tag, id, val, months, className) => {
    if (!tag) tag = 'td';

    let html = '';
    let cls = '';
    if (tag === 'td') {
      if (val !== '') {
        if (id === 'messages') {
          if (data.messages.length > 0) {
            let title = '';
            let imgFile = '';

            for (let m in data.messages) {
              const message = data.messages[m];

              if (imgFile === '' || message.msgType === 'error') {
                imgFile = message.msgType;
              }

              title += message.msgdate + ' ' + message.msg + '\n';
              cls = ' ' + imgFile + '_image';
            }

            val = this.createHoverImg(imgFile, title, months);
          } else {
            val = '';
          }
        } else if (id === 'interest_rate') {
          if (typeof val === 'number') {
            val = val.toFixed(2) || 0;
          } else if (typeof val === 'string') {
            val = Number.parseFloat(val);
            if (Number.isNaN(val)) {
              val = 0;
            }
          } else {
            val = 0;
          }
        } else {
          if (val?.toString().indexOf('.') > -1) {
            val = Number.parseInt(val);
          }
          val = Utils().formatNumber(val);
        }
      }
    }
    html += '<' + tag + ' class="' + className + cls;
    if (months === this.max_months - 1) {
      html += ' line';
    }
    html += '" >' + val + '</' + tag + '>';
    return html;
  };

  createHoverImg = (imgFile, title, month) => {
    const img = this.createImg(imgFile, '', month);
    const titleText = title.replaceAll('\n', '<br>');

    return `
			<div class="tooltip">
				${img}
				<div class="msgHover">
					${titleText}
				</div>
			</div>
		`;
  };

  createImg = (imgFile, title) => {
    const val =
      '<img width="20" src="' +
      import.meta.env.BASE_URL +
      'images/' +
      imgFile +
      '.png" title="' +
      title.trim() +
      '" alt="' +
      title.trim() +
      '" />';
    return val;
  };

  createTable = () => {
    let tbl =
      '<table id="result_table" aria-label="Monthly financial results" border="1" cellspacing="0" cellpadding="2">';

    tbl += this.createHdr('newDate', this.fieldNames['newDate']);
    tbl += this.createRow(null, 0, 'counter', this.fieldNames['counter'], 'divider');
    tbl += this.createRow(null, 0, 'messages', this.fieldNames['messages'], 'divider');

    if (this.state.accounts.length > 0) {
      for (const i of this.state.accounts) {
        const account = Utils().findObjectWithKey(this.newData.accounts, 'num', i);
        const accountName = account?.account_name || 'Account ' + i;
        const escapedAccountName = escapeHtml(accountName);
        tbl += this.createRow('accounts', i, 'balance', escapedAccountName + ' Balance');
        tbl += this.createRow('accounts', i, 'interest_rate', escapedAccountName + ' Interest Rate', 'detail');
        tbl += this.createRow('accounts', i, 'save_rate', escapedAccountName + ' Save Rate', 'divider');
      }
      tbl += this.createRow(null, 0, 'total_save', this.fieldNames['total_save'], '');
      tbl += this.createRow(null, 0, 'balance_growth', this.fieldNames['balance_growth'], '');
      tbl += this.createRow(null, 0, 'total_balance', this.fieldNames['total_balance'], 'divider bold');
    }

    if (this.state.loans.length > 0) {
      for (const j of this.state.loans) {
        tbl += this.createRow('loans', j, 'loan_amount', 'Loan ' + j + ' Amount', '');
        tbl += this.createRow('loans', j, 'monthly_payment', 'Loan ' + j + ' Payment', 'detail');
      }
      tbl += this.createRow(null, 0, 'total_debt', this.fieldNames['total_debt'], 'divider');
    }

    if (this.state.properties.length > 0) {
      for (const k of this.state.properties) {
        tbl += this.createRow('properties', k, 'property_value', 'Property ' + k + ' Value');
        tbl += this.createRow('properties', k, 'value_increase', 'Property ' + k + ' Increase', 'detail');
        tbl += this.createRow('properties', k, 'loan_amount', 'Property ' + k + ' Loan');
        tbl += this.createRow('properties', k, 'monthly_payment', 'Property ' + k + ' Payment', 'detail');
        tbl += this.createRow('properties', k, 'interest_rate', 'Property ' + k + ' Interest Rate', 'detail');
        tbl += this.createRow('properties', k, 'interest_month', 'Property ' + k + ' Interest', 'detail');
        tbl += this.createRow('properties', k, 'repayment_month', 'Property ' + k + ' Repayment', 'detail');
        tbl += this.createRow('properties', k, 'monthly_overpayment', 'Property ' + k + ' Overpayment', 'detail');
        tbl += this.createRow('properties', k, 'rent_value', 'Property ' + k + ' Rent', 'detail');
        tbl += this.createRow('properties', k, 'ltv', 'Property ' + k + ' LTV', 'detail');
        tbl += this.createRow('properties', k, 'cost', 'Property ' + k + ' Cost', 'detail');
        tbl += this.createRow('properties', k, 'equity', 'Property ' + k + ' Equity', 'divider bold');
      }
    }

    tbl += this.createRow(null, 0, 'gain_month', this.fieldNames['gain_month'], '');
    tbl += this.createRow(null, 0, 'total', this.fieldNames['total'], 'divider bold');
    tbl += '</table>';
    tbl += '<div className="clearfix"></div>';

    tbl += `
		<script>
		function handleHover(e) {
			alert('hi');
		}
		</script>
	`;
    return tbl;
  };

  render() {
    let account_names = PlannerUtils().createNamesList(this.state.accounts, 'account', 'account_name');
    const msgs = this.getAllMessages();

    return (
      <form className={classes.form} onSubmit={this.submitHandler} onChange={this.formChangeHandler} id="form1">
        <input
          type="text"
          id="scenario_name"
          data-help="plan"
          data-id="scenario_name"
          placeholder="Enter Plan Name"
          aria-label="Plan name"
          className={classes.inline_edit}
          onChange={this.onChangeStored}
          value={this.state.scenario_name}
        />
        {this.state.accountError && (
          <div className="error_message" data-react-managed="true" role="alert" aria-live="assertive">
            {this.state.accountError}
          </div>
        )}
        <div>
          {this.state.step === 'step1' && (
            <Card>
              <div className="panel">
                <div className="panelitem" data-help="accounts">
                  <div className={classes.actions}>
                    <button
                      data-id="add_button"
                      type="button"
                      aria-label="Add account"
                      className={classes.increaseFont}
                      onClick={this.addAccount}
                    >
                      +
                    </button>
                  </div>
                  <h3>Accounts</h3>
                  <div className="clearfix"></div>
                  <DataValue
                    data-type="info"
                    title="Total Accounts"
                    id="total_accounts"
                    val={this.state.accounts.length}
                  />
                  <DataValue data-type="info" title="Total Balance" id="total_balance" val="" />
                  <DataValue data-type="info" title="Total Save" id="total_save" val="" />
                </div>
                {this.state.accounts.map((item) => (
                  <Account key={item} num={item} removeAccount={this.removeAccount} />
                ))}
              </div>

              <div className="panel">
                <div className="panelitem" data-help="loans">
                  <div className={classes.actions}>
                    <button
                      data-id="add_button"
                      data-requires="account1"
                      type="button"
                      aria-label="Add loan"
                      className={classes.increaseFont}
                      onClick={this.addLoan}
                    >
                      +
                    </button>
                  </div>
                  <h3>Loans</h3>
                  <div className="clearfix"></div>
                  <DataValue data-type="info" title="Total Loans" id="total_loans" val={this.state.properties.length} />
                  <DataValue data-type="info" title="Total Debt" id="total_debt" val="" />
                </div>
                {this.state.loans.map((item) => (
                  <Loan key={item} num={item} removeLoan={this.removeLoan} account_names={account_names} />
                ))}
              </div>

              <div className="panel">
                <div className="panelitem" data-help="properties">
                  <div className={classes.actions}>
                    <button
                      data-id="add_button"
                      data-requires="account1"
                      type="button"
                      aria-label="Add property"
                      className={classes.increaseFont}
                      onClick={this.addProperty}
                    >
                      +
                    </button>
                  </div>
                  <h3>Properties</h3>
                  <div className="clearfix"></div>
                  <DataValue
                    data-type="info"
                    title="Total Properties"
                    id="total_properties"
                    val={this.state.properties.length}
                  />
                  <DataValue data-type="info" title="Total Value" id="total_value" val="" />
                  <DataValue data-type="info" title="Total Equity" id="total_equity" val="" />
                </div>
                {this.state.properties.map((item) => (
                  <Property key={item} num={item} removeProperty={this.removeProperty} />
                ))}
              </div>
              <div className="clearfix"></div>

              <div className={classes.actions} data-help="plan">
                <button data-id="events_button" data-requires="account1" data-action="advanced">
                  Events
                </button>
                <button data-id="step2_button" data-requires="account1" data-action="step2">
                  Next
                </button>
                <button data-id="new_plan_button" type="button" onClick={this.newScenario}>
                  New
                </button>
                <button data-id="help_button" data-help="step1" type="button" onClick={this.openPopup}>
                  {' '}
                  Help{' '}
                </button>
              </div>
              <div className="clearfix"></div>
            </Card>
          )}

          {this.state.step === 'step2' && (
            <Card>
              <div className="panel">
                <div className="panelitem" data-help="date_range" data-id="main">
                  <h3>Date Range</h3>
                  <li>
                    <label>
                      {' '}
                      Start Date: &nbsp;
                      <input
                        type="date"
                        data-id="startdate"
                        required="required"
                        data-type="date"
                        min="2000-01-01"
                        max="2099-12-31"
                        onChange={this.onChangeStored}
                        value={this.state.startdate}
                      />
                    </label>
                  </li>
                  <li>
                    <label>
                      {' '}
                      Months: &nbsp;
                      <input
                        type="number"
                        data-id="max_months"
                        max="999"
                        min="0"
                        onChange={this.onChangeStored}
                        value={this.state.max_months}
                      />
                    </label>
                  </li>
                  <li>
                    <label>
                      {' '}
                      Years: &nbsp;
                      <input
                        type="number"
                        data-id="max_years"
                        max="99"
                        min="0"
                        onChange={this.onChangeStored}
                        value={this.state.max_years}
                      />
                    </label>
                  </li>

                  <DataValue data-type="info" title="Total Months" id="total_months" val="" />
                  <DataValue data-type="info" title="End Date" id="enddate" val="" />
                </div>

                <div className="panelitem">
                  <h3>Events</h3>

                  <ul className={classes.event_list}>
                    {msgs.length > 0 ? (
                      msgs.map((item) => (
                        <div key={item.num} data-key={item.num}>
                          <li>
                            <div
                              className={classes.msgIcon}
                              dangerouslySetInnerHTML={{
                                __html: this.createImg(item.msgType, ''),
                              }}
                            />
                            <b>{item.msgdate}</b>
                            &nbsp; {item.msg}
                          </li>
                          <div className="clearfix"></div>
                        </div>
                      ))
                    ) : (
                      <li>There are no events</li>
                    )}
                  </ul>
                </div>
              </div>

              <div className="panel">
                <div className="panelitem" data-help="summary">
                  <h3>Summary</h3>
                  <DataValue data-type="info" data-prefix="currency" title="Start Total" id="start_total" val="" />
                  <DataValue data-type="info" data-prefix="currency" title="Final Total" id="final_total" val="" />
                  <DataValue data-type="info" data-prefix="currency" title="Cash Gain" id="gain_cash" val="" />
                  <DataValue data-type="info" data-prefix="currency" title="Equity Gain" id="gain_equity" val="" />
                  <DataValue data-type="info" data-prefix="currency" title="Total Gain" id="gain_total" val="" />
                  <DataValue data-type="info" data-prefix="currency" title="Gain/Month" id="gain_month" val="" />
                  <DataValue data-type="info" data-prefix="currency" title="Final Gain/Month" id="gain_final" val="" />
                  <DataValue data-type="info" title="Result" id="success" val="" />

                  <div className="error_message_container">
                    <div id="result_message" className="error_message hide"></div>
                  </div>
                  <div className="clearfix" />
                </div>
              </div>

              <div className="panel">
                <div className="panelitem" data-help="plan">
                  <h3>Plan</h3>
                  <li>
                    <label>
                      {' '}
                      Plan Name: &nbsp;
                      <input
                        type="text"
                        className={classes.wide}
                        data-id="scenario_name"
                        onChange={this.onChangeStored}
                        value={this.state.scenario_name}
                      />
                    </label>
                  </li>
                  <div className="hide">
                    <DataValue
                      cls="wide"
                      data-type="info"
                      title="Storage Key"
                      id="storage_key"
                      val={this.state.safe_name}
                    />
                  </div>
                  <li>
                    <label>
                      {' '}
                      Description &nbsp;
                      <textarea
                        className={classes.wide}
                        data-id="description"
                        onChange={this.onChangeStored}
                        value={this.state.description}
                        placeholder="Enter Description"
                      />
                    </label>
                  </li>
                </div>
              </div>

              <div className="clearfix"></div>
              <div className={classes.actions} data-help="plan">
                <button data-id="step1_button" data-action="step1">
                  Back
                </button>
                <button data-id="save_button" data-requires="name" data-action="calculate">
                  Save
                </button>
                <button className="hide" data-id="events_button" data-action="advanced">
                  Events
                </button>
                <button data-id="results_button" data-action="results">
                  Results
                </button>
                <button data-id="new_plan_button" type="button" onClick={this.newScenario}>
                  New
                </button>
                <button data-id="help_button" type="button" data-help="step2" onClick={this.openPopup}>
                  {' '}
                  Help{' '}
                </button>
              </div>
              <div className="clearfix"></div>
            </Card>
          )}
        </div>
      </form>
    );
  }
}

export default PlannerForm;
