import React from 'react';
import NumberInput, { FieldHelp } from '../ui/NumberInput';
import classes from './Planner.module.css';

const ACCOUNT_ID_PREFIX = 'account';
const INVALID_ACCOUNT_WARNING = 'Could not load saved account: ';
const DEFAULT_ACCOUNT_DATA = Object.freeze({
  account_name: '',
  balance: '0',
  save_rate: '0',
  interest_rate: '0',
});
const ACCOUNT_FIELDS = new Set(Object.keys(DEFAULT_ACCOUNT_DATA));

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function normalizeAccountData(value) {
  const savedData = isRecord(value) ? value : {};

  return Object.fromEntries(
    Object.entries(DEFAULT_ACCOUNT_DATA).map(([field, fallback]) => {
      const savedValue = savedData[field];
      if (field === 'account_name') {
        return [field, typeof savedValue === 'string' ? savedValue : fallback];
      }

      if (typeof savedValue === 'string') return [field, savedValue];
      if (typeof savedValue === 'number' && Number.isFinite(savedValue)) {
        return [field, String(savedValue)];
      }
      return [field, fallback];
    }),
  );
}

function loadSavedAccount(accountId) {
  const rawData = localStorage.getItem(accountId);
  if (rawData === null) return { ...DEFAULT_ACCOUNT_DATA };

  let savedData;
  try {
    savedData = JSON.parse(rawData);
  } catch (error) {
    console.warn(INVALID_ACCOUNT_WARNING + accountId, error);
    return { ...DEFAULT_ACCOUNT_DATA };
  }

  if (!isRecord(savedData)) {
    console.warn(INVALID_ACCOUNT_WARNING + accountId);
  }
  return normalizeAccountData(savedData);
}

class Account extends React.Component {
  accountId;

  constructor(props) {
    super(props);

    this.onChangeStored = this.onChangeStored.bind(this);
    this.accountId = ACCOUNT_ID_PREFIX + this.props.num;
    this.state = { ...DEFAULT_ACCOUNT_DATA };
  }

  // React Life Cycle
  componentDidMount() {
    this.setState(loadSavedAccount(this.accountId));
  }

  componentDidUpdate(_prevProps, prevState) {
    if (prevState !== this.state) {
      localStorage.setItem(this.accountId, JSON.stringify(this.state));
    }
  }

  // Form Events

  onChangeStored(e) {
    const field = e?.target?.dataset?.id;
    const value = e?.target?.value;
    if (!ACCOUNT_FIELDS.has(field) || typeof value !== 'string') return;
    this.setState({ [field]: value });
  }

  // amount field
  inputChangeHandler = (id, val) => {
    if (!ACCOUNT_FIELDS.has(id) || (typeof val !== 'string' && !(typeof val === 'number' && Number.isFinite(val)))) {
      return;
    }
    this.setState({ [id]: String(val) });
  };

  render() {
    return (
      <div className="panelitem highlight" data-id={this.accountId} data-help="account">
        <div className={classes.actions}>
          <button
            type="button"
            data-id={this.props.num}
            aria-label={`Delete account ${this.props.num}`}
            onClick={this.props.removeAccount}
          >
            {' '}
            X{' '}
          </button>
        </div>

        <input
          type="text"
          data-inline="true"
          data-id="account_name"
          placeholder="Enter Name"
          aria-label={`Account ${this.props.num} name`}
          className={classes.inline_edit}
          onChange={this.onChangeStored}
          value={this.state.account_name}
        />
        <div className="clearfix"></div>

        <NumberInput
          data-id="balance"
          id={`${this.accountId}-balance`}
          title="Balance"
          ariaLabel={`Account ${this.props.num} balance`}
          helpText="Balance on the plan start date."
          tooltipText="Starting cash in this account before projected savings, interest, and scheduled events."
          required="required"
          inputChangeHandler={this.inputChangeHandler}
          val={this.state.balance}
        />
        <NumberInput
          data-id="save_rate"
          id={`${this.accountId}-save_rate`}
          title="Save Rate"
          ariaLabel={`Account ${this.props.num} save rate`}
          helpText="Amount added to this account each month."
          tooltipText="Enter 0 if you do not plan to make regular monthly contributions to this account."
          required="required"
          inputChangeHandler={this.inputChangeHandler}
          val={this.state.save_rate}
        />

        <FieldHelp
          id={`${this.accountId}-interest_rate`}
          helpText="Annual interest rate for this account."
          tooltipText="Leave at 0 for accounts that do not earn interest; the annual rate is used in the monthly projection."
        >
          <label>
            {' '}
            Interest Rate: &nbsp;
            <input
              id={`${this.accountId}-interest_rate`}
              type="number"
              data-id="interest_rate"
              aria-label={`Account ${this.props.num} interest rate`}
              aria-describedby={`${this.accountId}-interest_rate-help ${this.accountId}-interest_rate-tooltip`}
              required="required"
              min="0"
              max="100"
              step="0.1"
              data-type="percent"
              onChange={this.onChangeStored}
              value={this.state.interest_rate}
            />
          </label>
        </FieldHelp>
      </div>
    );
  }
}

export default Account;
