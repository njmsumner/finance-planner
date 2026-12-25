import React from 'react';
import { Utils } from '../../utils/utils.js';
import NumberInput from '../ui/NumberInput';
import SelectFromList from '../ui/SelectFromList';
import classes from './Planner.module.css';

const LOAN_ID_PREFIX = 'loan';
const INVALID_LOAN_WARNING = 'Could not load saved loan: ';
const LOAN_SAVE_WARNING = 'Could not save loan: ';
const DEFAULT_LOAN_DATA = Object.freeze({
  loan_name: '',
  account_from: '',
  monthly_payment: '',
  num_months: '',
  loan_amount: '',
});
const LOAN_FIELDS = new Set(Object.keys(DEFAULT_LOAN_DATA));

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isValidAccountId(value) {
  return typeof value === 'string' || (typeof value === 'number' && Number.isFinite(value));
}

function getAccountNames(accountNames) {
  if (!Array.isArray(accountNames)) return [];

  return accountNames.filter(
    (account) =>
      isRecord(account) &&
      isValidAccountId(account.id) &&
      (typeof account.name === 'string' || (typeof account.name === 'number' && Number.isFinite(account.name))),
  );
}

function createDefaultLoanData(accountNames) {
  const accounts = getAccountNames(accountNames);
  return {
    ...DEFAULT_LOAN_DATA,
    account_from: accounts.length > 0 ? accounts[0].id : '',
  };
}

function normalizeLoanData(value, defaultData) {
  if (!isRecord(value)) return { ...defaultData };

  return {
    loan_name: typeof value.loan_name === 'string' ? value.loan_name : defaultData.loan_name,
    account_from: isValidAccountId(value.account_from) ? value.account_from : defaultData.account_from,
    monthly_payment: normalizeInputValue(value.monthly_payment, defaultData.monthly_payment),
    num_months: normalizeInputValue(value.num_months, defaultData.num_months),
    loan_amount: normalizeInputValue(value.loan_amount, defaultData.loan_amount),
  };
}

function normalizeInputValue(value, fallback) {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return fallback;
}

function loadSavedLoan(loanId, defaultData) {
  let rawData;
  try {
    rawData = localStorage.getItem(loanId);
  } catch (error) {
    console.warn(INVALID_LOAN_WARNING + loanId, error);
    return { ...defaultData };
  }

  if (rawData === null) return { ...defaultData };

  let savedData;
  try {
    savedData = JSON.parse(rawData);
  } catch (error) {
    console.warn(INVALID_LOAN_WARNING + loanId, error);
    return { ...defaultData };
  }

  if (!isRecord(savedData)) console.warn(INVALID_LOAN_WARNING + loanId);
  return normalizeLoanData(savedData, defaultData);
}

function parseLoanNumber(value) {
  const parsedValue = Utils().parseNumber(value);
  return Number.isFinite(parsedValue) ? parsedValue : 0;
}

class Loan extends React.Component {
  loanId;

  constructor(props) {
    super(props);

    this.onChangeStored = this.onChangeStored.bind(this);

    this.loanId = LOAN_ID_PREFIX + this.props.num;
    this.defaultState = createDefaultLoanData(this.props.account_names);
    this.state = { ...this.defaultState };
  }

  // React Life Cycle

  componentDidMount() {
    this.setState(loadSavedLoan(this.loanId, this.defaultState));
  }

  componentDidUpdate(_prevProps, prevState) {
    if (prevState === this.state) return;

    try {
      localStorage.setItem(this.loanId, JSON.stringify(this.state));
    } catch (error) {
      console.warn(LOAN_SAVE_WARNING + this.loanId, error);
    }
  }

  // Form Events

  onChangeStored(e) {
    const target = e?.target;
    if (!target || typeof target.value !== 'string') return;
    this.updateLoanAmounts(target.dataset?.id, target.value);
  }

  inputChangeHandler = (id, val) => {
    this.updateLoanAmounts(id, val);
  };

  updateLoanAmounts = (id, val) => {
    if (!LOAN_FIELDS.has(id)) return;
    if (typeof val !== 'string' && !(typeof val === 'number' && Number.isFinite(val))) return;

    const loanData = { ...this.state, [id]: String(val) };
    this.updateLoanAmount(id, loanData);

    this.setState(loanData);
  };

  updateLoanAmount = (id, loanData) => {
    if (id === 'loan_amount') {
      const monthlyPayment = parseLoanNumber(loanData.monthly_payment);
      if (monthlyPayment > 0) {
        const months = Math.floor(0.999999 + parseLoanNumber(loanData.loan_amount) / monthlyPayment);
        loanData.num_months = Number.isFinite(months) ? months : 0;
      }
    } else {
      const loanAmount = parseLoanNumber(loanData.num_months) * parseLoanNumber(loanData.monthly_payment);
      loanData.loan_amount = Utils().formatNumber(Number.isFinite(loanAmount) ? loanAmount : 0);
    }
  };

  render() {
    const accountNames = getAccountNames(this.props.account_names);

    return (
      <div className='panelitem highlight' data-id={this.loanId} data-help='loan'>
        <div className={classes.actions}>
          <button
            type='button'
            data-id={this.props.num}
            aria-label={`Delete loan ${this.props.num}`}
            onClick={this.props.removeLoan}
          >
            {' '}
            X{' '}
          </button>
        </div>

        <input
          type='text'
          data-inline='true'
          data-id='loan_name'
          placeholder='Enter Name'
          aria-label={`Loan ${this.props.num} name`}
          className={classes.inline_edit}
          onChange={this.onChangeStored}
          value={this.state.loan_name}
        />
        <div className='clearfix'></div>

        <SelectFromList
          data-id='account_from'
          title='Account From'
          ariaLabel={`Loan ${this.props.num} account from`}
          names={accountNames}
          inputChangeHandler={this.inputChangeHandler}
          val={this.state.account_from}
        />
        <NumberInput
          data-id='monthly_payment'
          title='Monthly Payment'
          ariaLabel={`Loan ${this.props.num} monthly payment`}
          required='required'
          inputChangeHandler={this.inputChangeHandler}
          val={this.state.monthly_payment}
        />

        <div className={classes.form_item}>
          <label>
            {' '}
            Number of Months: &nbsp;
            <input
              type='number'
              data-id='num_months'
              aria-label={`Loan ${this.props.num} number of months`}
              required='required'
              min='0'
              max='999'
              step='1'
              onChange={this.onChangeStored}
              value={this.state.num_months}
            />
          </label>
        </div>

        <NumberInput
          data-key={this.loanId}
          data-id='loan_amount'
          title='Total Loan Amount'
          ariaLabel={`Loan ${this.props.num} total loan amount`}
          required='required'
          inputChangeHandler={this.inputChangeHandler}
          val={this.state.loan_amount}
        />
      </div>
    );
  }
}

export default Loan;
