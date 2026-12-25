import { Utils } from './utils.js';

const FORMAT_NAME = 'finance-planner-results';
const FORMAT_VERSION = 1;

function finiteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function monetaryValue(value) {
  const number = finiteNumber(value);
  return number === null ? null : Number((number + Math.sign(number) * Number.EPSILON).toFixed(2));
}

function textValue(value) {
  return typeof value === 'string' ? value : null;
}

function mapRecords(records, mapper) {
  return Array.isArray(records) ? records.map(mapper) : [];
}

function mapMonthlyResult(data) {
  return {
    month: finiteNumber(data.counter),
    date: textValue(data.newDate),
    totals: {
      cashBalance: monetaryValue(data.total_balance),
      debtBalance: monetaryValue(data.total_debt),
      propertyValue: monetaryValue(data.total_value),
      propertyEquity: monetaryValue(data.total_equity),
      netWorth: monetaryValue(data.total),
      monthlySavings: monetaryValue(data.total_save),
      monthlyGain: monetaryValue(data.gain_month),
      balanceGrowth: monetaryValue(data.balance_growth),
      monthlyMortgageRepayment: monetaryValue(data.total_repayment_month),
    },
    accounts: mapRecords(data.accounts, (account) => ({
      id: account.num ?? null,
      name: textValue(account.account_name),
      balance: monetaryValue(account.balance),
      monthlySavings: monetaryValue(account.save_rate),
      annualInterestRatePercent: finiteNumber(account.interest_rate),
    })),
    loans: mapRecords(data.loans, (loan) => ({
      id: loan.num ?? null,
      name: textValue(loan.loan_name),
      balance: monetaryValue(loan.loan_amount),
      monthlyPayment: monetaryValue(loan.monthly_payment),
    })),
    properties: mapRecords(data.properties, (property) => ({
      id: property.num ?? null,
      name: textValue(property.property_name),
      value: monetaryValue(property.property_value),
      mortgageBalance: monetaryValue(property.loan_amount),
      monthlyPayment: monetaryValue(property.monthly_payment),
      equity: monetaryValue(property.equity),
      annualInterestRatePercent: finiteNumber(property.interest_rate),
      annualAppreciationRatePercent: finiteNumber(property.appreciation_rate),
      monthlyRent: monetaryValue(property.rent_value),
      monthlyCost: monetaryValue(property.cost),
      loanToValuePercent: finiteNumber(property.ltv),
    })),
    messages: mapRecords(data.messages, (message) => ({
      type: textValue(message.msgType),
      text: textValue(message.msg),
      date: textValue(message.msgdate),
    })),
  };
}

/** Create the stable v1 machine-readable representation of one calculation. */
export function createResultsExport({ planName, dataStart, dataEnd, monthlyResults }) {
  const failureMessage = textValue(dataEnd?.failedMsg) || '';
  const startTotal = monetaryValue(dataStart?.total);
  const finalTotal = monetaryValue(dataEnd?.total);
  const cashGain =
    finiteNumber(dataEnd?.total_balance) !== null && finiteNumber(dataStart?.total_balance) !== null
      ? monetaryValue(dataEnd.total_balance - dataStart.total_balance)
      : null;
  const equityGain =
    finiteNumber(dataEnd?.total_equity) !== null && finiteNumber(dataStart?.total_equity) !== null
      ? monetaryValue(dataEnd.total_equity - dataStart.total_equity)
      : null;
  const netWorthGain = finalTotal !== null && startTotal !== null ? monetaryValue(finalTotal - startTotal) : null;
  const months = finiteNumber(dataEnd?.counter) ?? 0;

  return {
    format: FORMAT_NAME,
    version: FORMAT_VERSION,
    units: {
      currency: 'GBP',
      monetaryValues: 'GBP',
      rates: 'percent',
      dates: 'DD/MM/YYYY',
    },
    plan: {
      name: textValue(planName) || 'Results',
      startDate: textValue(dataStart?.newDate),
      endDate: textValue(dataEnd?.newDate),
    },
    status: {
      state: failureMessage ? 'failed' : 'success',
      message: failureMessage || null,
    },
    summary: {
      currency: 'GBP',
      months,
      startTotal,
      finalTotal,
      cashGain,
      equityGain,
      netWorthGain,
      averageMonthlyGain:
        finiteNumber(dataEnd?.counter) > 0 && netWorthGain !== null ? monetaryValue(netWorthGain / dataEnd.counter) : 0,
    },
    monthlyResults: mapRecords(monthlyResults, mapMonthlyResult),
  };
}

/** Trigger a browser download for a previously built result export. */
export function downloadResultsExport(exportData, triggerDownload = Utils().triggerDownload) {
  const fileName = `export_results_${new Date().toISOString().slice(0, 10)}.json`;
  const content = `${JSON.stringify(exportData, null, 2)}\n`;
  triggerDownload('application/json', content, fileName);
}

/** Download the most recently calculated structured result from browser storage. */
export function exportStoredResults() {
  const serialized = localStorage.getItem('results_json');
  if (serialized === null) {
    console.warn('Structured calculation results are unavailable; recalculate the plan before exporting JSON.');
    return false;
  }

  let exportData;
  try {
    exportData = JSON.parse(serialized);
  } catch (error) {
    console.warn('Could not parse structured calculation results.', error);
    return false;
  }

  if (
    !exportData ||
    typeof exportData !== 'object' ||
    Array.isArray(exportData) ||
    exportData.format !== FORMAT_NAME ||
    exportData.version !== FORMAT_VERSION
  ) {
    console.warn('Stored structured calculation results have an unsupported format.');
    return false;
  }

  downloadResultsExport(exportData);
  return true;
}
