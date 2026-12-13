import { useEffect, useMemo, useState } from 'react';
import { DateUtils } from '../../utils/date-utils.js';
import { calculateAmortization, parseAmount } from '../../utils/finance-calculations.js';
import { readJson, writeJson } from '../../utils/storage.js';
import { Utils } from '../../utils/utils.js';
import classes from '../planner/Planner.module.css';
import DataValue from '../ui/DataValue';
import NumberInput from '../ui/NumberInput';

const STORAGE_KEY = 'tool_Amortization';
const EMPTY_VALUE = '';
const LOAN_AMOUNT_FIELD = 'loan_amount';
const INTEREST_RATE_FIELD = 'interest_rate';
const MONTHLY_PAYMENT_FIELD = 'monthly_payment';
const YEAR_FIELD = 'num_years';
const PAYMENT_FIELD = 'num_payments';
const START_DATE_FIELD = 'start_date';
const SHARED_DATA_FIELDS = new Set([LOAN_AMOUNT_FIELD, INTEREST_RATE_FIELD, MONTHLY_PAYMENT_FIELD]);
const MONTHS_PER_YEAR = 12;
const MAX_ANNUAL_RATE = 100;
const MAX_MONTHS = 999;
const MAX_YEARS = Math.floor(MAX_MONTHS / MONTHS_PER_YEAR);
const MIN_DATE = '1970-01-01';
const MAX_DATE = '2099-12-31';
const EMPTY_SHARED_DATA = {
  [LOAN_AMOUNT_FIELD]: EMPTY_VALUE,
  [INTEREST_RATE_FIELD]: EMPTY_VALUE,
  [MONTHLY_PAYMENT_FIELD]: EMPTY_VALUE,
};
const DEFAULT_TERM = {
  [YEAR_FIELD]: '25',
  [PAYMENT_FIELD]: '300',
  [START_DATE_FIELD]: DateUtils().formatDateForInput(),
};
const CALCULATOR_TITLE = 'Amortization Calculator';
const LOAN_AMOUNT_TITLE = 'Initial Loan Amount';
const INTEREST_RATE_TITLE = 'Interest Rate';
const MONTHLY_PAYMENT_TITLE = 'Monthly Payment';
const START_DATE_TITLE = 'Start Date';
const YEARS_REMAINING_TITLE = 'Years Remaining';
const MONTHS_REMAINING_TITLE = 'Or Months Remaining';
const AMOUNT_PAID_TITLE = 'Amount Paid';
const AMOUNT_REMAINING_TITLE = 'Amount Remaining';
const SUBMIT_LABEL = 'Go';
const INFO_DATA_TYPE = 'info';
const AMOUNT_PAID_ID = 'amount_paid';
const AMOUNT_REMAINING_ID = 'amount_remaining';
const RATE_STEP = '0.01';
const INTEGER_STEP = '1';
const MIN_RATE = '0';
const MIN_MONTHS = '1';
const MIN_YEARS = '0';

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function normalizeInputValue(value) {
  if (typeof value === 'string') return value;
  return typeof value === 'number' && Number.isFinite(value) ? String(value) : EMPTY_VALUE;
}

function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const [year, month, day] = value.split('-').map(Number);
  if (year < 1970 || year > 2099) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year
    && date.getUTCMonth() === month - 1
    && date.getUTCDate() === day;
}

function normalizeIntegerValue(value, minimum, maximum) {
  const normalized = normalizeInputValue(value);
  if (!/^\d+$/.test(normalized)) return EMPTY_VALUE;

  const number = Number(normalized);
  return Number.isInteger(number) && number >= minimum && number <= maximum
    ? normalized
    : EMPTY_VALUE;
}

function normalizeSharedData(data) {
  if (!isObject(data)) return { ...EMPTY_SHARED_DATA };

  return {
    ...data,
    [LOAN_AMOUNT_FIELD]: normalizeInputValue(data[LOAN_AMOUNT_FIELD]),
    [INTEREST_RATE_FIELD]: normalizeInputValue(data[INTEREST_RATE_FIELD]),
    [MONTHLY_PAYMENT_FIELD]: normalizeInputValue(data[MONTHLY_PAYMENT_FIELD]),
  };
}

function normalizeTerm(data) {
  if (!isObject(data)) return { ...DEFAULT_TERM };

  return {
    [YEAR_FIELD]: normalizeIntegerValue(
      data[YEAR_FIELD] === undefined ? DEFAULT_TERM[YEAR_FIELD] : data[YEAR_FIELD],
      0,
      MAX_YEARS,
    ),
    [PAYMENT_FIELD]: normalizeIntegerValue(
      data[PAYMENT_FIELD] === undefined ? DEFAULT_TERM[PAYMENT_FIELD] : data[PAYMENT_FIELD],
      1,
      MAX_MONTHS,
    ),
    [START_DATE_FIELD]: isValidDate(data[START_DATE_FIELD])
      ? data[START_DATE_FIELD]
      : DEFAULT_TERM[START_DATE_FIELD],
  };
}

function getAmortizationResult(sharedData, paymentCount) {
  const principal = parseAmount(sharedData[LOAN_AMOUNT_FIELD]);
  const annualRate = parseAmount(sharedData[INTEREST_RATE_FIELD]);
  const payment = parseAmount(sharedData[MONTHLY_PAYMENT_FIELD]);
  const months = parseAmount(paymentCount);

  if (
    principal === null
    || principal < 0
    || annualRate === null
    || annualRate < 0
    || annualRate > MAX_ANNUAL_RATE
    || payment === null
    || payment < 0
    || months === null
    || !Number.isInteger(months)
    || months <= 0
    || months > MAX_MONTHS
  ) {
    return null;
  }

  const result = calculateAmortization(principal, annualRate, payment, months);
  return Number.isFinite(result.amountPaid) && Number.isFinite(result.amountRemaining)
    ? result
    : null;
}

function AmortizationTool({ sharedData, handleChange }) {
  const safeSharedData = normalizeSharedData(sharedData);
  const [term, setTerm] = useState(() => normalizeTerm(readJson(STORAGE_KEY, {})));

  useEffect(() => {
    writeJson(STORAGE_KEY, term);
  }, [term]);

  const result = useMemo(
    () => getAmortizationResult(safeSharedData, term[PAYMENT_FIELD]),
    [
      safeSharedData[LOAN_AMOUNT_FIELD],
      safeSharedData[INTEREST_RATE_FIELD],
      safeSharedData[MONTHLY_PAYMENT_FIELD],
      term[PAYMENT_FIELD],
    ],
  );

  function updateShared(id, value) {
    if (typeof handleChange === 'function' && SHARED_DATA_FIELDS.has(id)) {
      handleChange({ ...safeSharedData, [id]: value });
    }
  }

  function updateTerm(id, value) {
    if (typeof value !== 'string') return;

    if (id === START_DATE_FIELD) {
      if (value !== EMPTY_VALUE && !isValidDate(value)) return;
      setTerm((current) => ({ ...current, [START_DATE_FIELD]: value }));
      return;
    }

    if (id === YEAR_FIELD) {
      const years = value === EMPTY_VALUE ? null : Number(value);
      if (
        value !== EMPTY_VALUE
        && (!/^\d+$/.test(value) || !Number.isInteger(years) || years < 0 || years > MAX_YEARS)
      ) {
        return;
      }

      setTerm((current) => ({
        ...current,
        [YEAR_FIELD]: value,
        [PAYMENT_FIELD]: years === null ? EMPTY_VALUE : String(years * MONTHS_PER_YEAR),
      }));
      return;
    }

    if (id === PAYMENT_FIELD) {
      if (value !== EMPTY_VALUE && normalizeIntegerValue(value, 1, MAX_MONTHS) === EMPTY_VALUE) return;
      setTerm((current) => ({ ...current, [PAYMENT_FIELD]: value }));
    }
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
        <NumberInput
          data-id={MONTHLY_PAYMENT_FIELD}
          title={MONTHLY_PAYMENT_TITLE}
          required
          val={safeSharedData[MONTHLY_PAYMENT_FIELD]}
          inputChangeHandler={updateShared}
        />
        <div className={classes.form_item}>
          <label>
            {START_DATE_TITLE}: &nbsp;
            <input
              type="date"
              required
              data-id={START_DATE_FIELD}
              min={MIN_DATE}
              max={MAX_DATE}
              value={term[START_DATE_FIELD]}
              onChange={(event) => updateTerm(START_DATE_FIELD, event.target.value)}
            />
          </label>
        </div>
        <div className={classes.form_item}>
          <label>
            {YEARS_REMAINING_TITLE}: &nbsp;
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
            {MONTHS_REMAINING_TITLE}: &nbsp;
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
          title={AMOUNT_PAID_TITLE}
          id={AMOUNT_PAID_ID}
          value={result ? formatResult(result.amountPaid) : EMPTY_VALUE}
        />
        <DataValue
          data-type={INFO_DATA_TYPE}
          title={AMOUNT_REMAINING_TITLE}
          id={AMOUNT_REMAINING_ID}
          value={result ? formatResult(result.amountRemaining) : EMPTY_VALUE}
        />
        <div className={classes.actions}>
          <button className="hide" type="submit">{SUBMIT_LABEL}</button>
        </div>
        <div className="clearfix" />
      </form>
    </div>
  );
}

export default AmortizationTool;
