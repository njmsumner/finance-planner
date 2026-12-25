import { useEffect, useMemo, useState } from 'react';
import { calculateMortgagePayment, parseAmount } from '../../utils/finance-calculations.js';
import { readJson, writeJson } from '../../utils/storage.js';
import { Utils } from '../../utils/utils.js';
import classes from '../planner/Planner.module.css';
import DataValue from '../ui/DataValue';
import NumberInput from '../ui/NumberInput';

const STORAGE_KEY = 'tool_MortgagePayment';
const EMPTY_VALUE = '';
const LOAN_AMOUNT_FIELD = 'loan_amount';
const INTEREST_RATE_FIELD = 'interest_rate';
const SHARED_DATA_FIELDS = [LOAN_AMOUNT_FIELD, INTEREST_RATE_FIELD];
const YEAR_FIELD = 'num_years';
const PAYMENT_FIELD = 'num_payments';
const MONTHLY_PAYMENT_ID = 'monthly_payment';
const TOTAL_INTEREST_ID = 'total_interest';
const INFO_DATA_TYPE = 'info';
const EMPTY_SHARED_DATA = {
  [LOAN_AMOUNT_FIELD]: EMPTY_VALUE,
  [INTEREST_RATE_FIELD]: EMPTY_VALUE,
};
const DEFAULT_TERM = { [YEAR_FIELD]: '25', [PAYMENT_FIELD]: '300' };
const MONTHS_PER_YEAR = 12;
const MAX_ANNUAL_RATE = 100;
const MAX_YEARS_VALUE = 99;
const MIN_RATE = '0';
const MIN_YEARS = '0';
const MAX_YEARS = String(MAX_YEARS_VALUE);
const INTEGER_STEP = '1';
const CALCULATOR_TITLE = 'Mortgage Payment Calculator';
const LOAN_AMOUNT_TITLE = 'Initial Loan Amount';
const INTEREST_RATE_TITLE = 'Interest Rate';
const TERM_YEARS_TITLE = 'Mortgage Term Years';
const TERM_MONTHS_TITLE = 'Or Mortgage Term Months';
const MONTHLY_PAYMENT_TITLE = 'Monthly Payment';
const TOTAL_INTEREST_TITLE = 'Total Interest';
const SUBMIT_LABEL = 'Go';
const RATE_STEP = '0.01';
const MIN_MONTHS = '1';
const MAX_MONTHS = '999';

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function normalizeInputValue(value) {
  if (typeof value === 'string') return value;
  return typeof value === 'number' && Number.isFinite(value) ? String(value) : EMPTY_VALUE;
}

function normalizeSharedData(data) {
  if (!isObject(data)) return { ...EMPTY_SHARED_DATA };

  return SHARED_DATA_FIELDS.reduce((normalized, field) => {
    normalized[field] = normalizeInputValue(data[field]);
    return normalized;
  }, {});
}

function normalizeTerm(data) {
  if (!isObject(data)) return { ...DEFAULT_TERM };

  return {
    [YEAR_FIELD]: data[YEAR_FIELD] === undefined ? DEFAULT_TERM[YEAR_FIELD] : normalizeInputValue(data[YEAR_FIELD]),
    [PAYMENT_FIELD]:
      data[PAYMENT_FIELD] === undefined ? DEFAULT_TERM[PAYMENT_FIELD] : normalizeInputValue(data[PAYMENT_FIELD]),
  };
}

function getMortgageResult(sharedData, paymentCount) {
  const principal = parseAmount(sharedData.loan_amount);
  const annualRate = parseAmount(sharedData.interest_rate);
  const months = parseAmount(paymentCount);
  if (
    principal === null ||
    principal < 0 ||
    annualRate === null ||
    annualRate < 0 ||
    annualRate > MAX_ANNUAL_RATE ||
    months === null ||
    !Number.isInteger(months) ||
    months <= 0
  ) {
    return null;
  }

  const result = calculateMortgagePayment(principal, annualRate, months);
  return Number.isFinite(result.monthlyPayment) && Number.isFinite(result.totalInterest) ? result : null;
}

function MortgagePaymentTool({ sharedData, handleChange }) {
  const safeSharedData = normalizeSharedData(sharedData);
  const [term, setTerm] = useState(() => normalizeTerm(readJson(STORAGE_KEY, {})));

  useEffect(() => {
    writeJson(STORAGE_KEY, term);
  }, [term]);

  const result = useMemo(() => {
    return getMortgageResult(safeSharedData, term[PAYMENT_FIELD]);
  }, [safeSharedData.loan_amount, safeSharedData.interest_rate, term[PAYMENT_FIELD]]);

  function updateShared(id, value) {
    if (typeof handleChange === 'function' && SHARED_DATA_FIELDS.includes(id)) {
      handleChange({ ...safeSharedData, [id]: value });
    }
  }

  function updateTerm(id, value) {
    if (typeof value !== 'string' || ![YEAR_FIELD, PAYMENT_FIELD].includes(id)) return;

    setTerm((current) => {
      if (id !== YEAR_FIELD) return { ...current, [id]: value };

      const years = value === EMPTY_VALUE ? null : Number(value);
      if (years !== null && (!Number.isInteger(years) || years < 0 || years > MAX_YEARS_VALUE)) return current;

      return {
        ...current,
        [YEAR_FIELD]: value,
        [PAYMENT_FIELD]: years === null ? EMPTY_VALUE : String(years * MONTHS_PER_YEAR),
      };
    });
  }

  function formatResult(value) {
    return Number.isFinite(value) ? Utils().formatNumber(Math.round(value)) : EMPTY_VALUE;
  }

  return (
    <div className="panelitem">
      <form className={classes.form} onSubmit={(event) => event.preventDefault()}>
        <h2>{CALCULATOR_TITLE}</h2>
        <NumberInput
          data-id={LOAN_AMOUNT_FIELD}
          title={LOAN_AMOUNT_TITLE}
          required
          val={safeSharedData[LOAN_AMOUNT_FIELD]}
          inputChangeHandler={updateShared}
        />
        <div className={classes.form_item}>
          <label>
            {INTEREST_RATE_TITLE}: &nbsp;
            <input
              type="number"
              data-id={INTEREST_RATE_FIELD}
              required
              min={MIN_RATE}
              max={MAX_ANNUAL_RATE}
              step={RATE_STEP}
              value={safeSharedData[INTEREST_RATE_FIELD]}
              onChange={(event) => updateShared(INTEREST_RATE_FIELD, event.target.value)}
            />
          </label>
        </div>
        <div className={classes.form_item}>
          <label>
            {TERM_YEARS_TITLE}: &nbsp;
            <input
              type="number"
              data-id={YEAR_FIELD}
              min={MIN_YEARS}
              max={MAX_YEARS}
              step={INTEGER_STEP}
              value={term[YEAR_FIELD]}
              onChange={(event) => updateTerm(YEAR_FIELD, event.target.value)}
            />
          </label>
        </div>
        <div className={classes.form_item}>
          <label>
            {TERM_MONTHS_TITLE}: &nbsp;
            <input
              type="number"
              data-id={PAYMENT_FIELD}
              required
              min={MIN_MONTHS}
              max={MAX_MONTHS}
              step={INTEGER_STEP}
              value={term[PAYMENT_FIELD]}
              onChange={(event) => updateTerm(PAYMENT_FIELD, event.target.value)}
            />
          </label>
        </div>
        <DataValue
          data-type={INFO_DATA_TYPE}
          title={MONTHLY_PAYMENT_TITLE}
          id={MONTHLY_PAYMENT_ID}
          value={result ? formatResult(result.monthlyPayment) : EMPTY_VALUE}
        />
        <DataValue
          data-type={INFO_DATA_TYPE}
          title={TOTAL_INTEREST_TITLE}
          id={TOTAL_INTEREST_ID}
          value={result ? formatResult(result.totalInterest) : EMPTY_VALUE}
        />
        <div className={classes.actions}>
          <button className="hide" type="submit">
            {SUBMIT_LABEL}
          </button>
        </div>
        <div className="clearfix" />
      </form>
    </div>
  );
}

export default MortgagePaymentTool;
