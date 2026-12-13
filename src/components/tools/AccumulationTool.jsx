import { useEffect, useMemo, useState } from 'react';
import { calculateAccumulation, parseAmount } from '../../utils/finance-calculations.js';
import { readJson, writeJson } from '../../utils/storage.js';
import { Utils } from '../../utils/utils.js';
import classes from '../planner/Planner.module.css';
import DataValue from '../ui/DataValue';
import NumberInput from '../ui/NumberInput';

const STORAGE_KEY = 'tool_Accumulation';
const EMPTY_VALUE = '';
const AMOUNT_FIELD = 'amount';
const RATE_FIELD = 'rate';
const YEAR_FIELD = 'num_years';
const PAYMENT_FIELD = 'num_payments';
const SHARED_DATA_FIELDS = new Set([AMOUNT_FIELD, RATE_FIELD]);
const MONTHS_PER_YEAR = 12;
const MAX_MONTHS = 999;
const MAX_YEARS = Math.floor(MAX_MONTHS / MONTHS_PER_YEAR);
const MIN_RATE = -100;
const MAX_RATE = 100;
const DEFAULT_SHARED_DATA = {
  [AMOUNT_FIELD]: EMPTY_VALUE,
  [RATE_FIELD]: EMPTY_VALUE,
};
const DEFAULT_TERM = {
  [YEAR_FIELD]: '10',
  [PAYMENT_FIELD]: '120',
};
const CALCULATOR_TITLE = 'Accumulation Calculator';
const INITIAL_AMOUNT_TITLE = 'Initial Amount';
const RATE_TITLE = 'Rate';
const YEARS_TITLE = 'Years';
const MONTHS_TITLE = 'Or Months';
const INCREASE_TITLE = 'Increase';
const ACCUMULATED_AMOUNT_TITLE = 'Amount';
const INCREASE_ID = 'increase';
const ACCUMULATED_AMOUNT_ID = 'accumulated_amount';
const INFO_DATA_TYPE = 'info';
const SUBMIT_LABEL = 'Go';
const RATE_STEP = '0.01';
const INTEGER_STEP = '1';

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function normalizeInputValue(value) {
  if (typeof value === 'string') return value;
  return typeof value === 'number' && Number.isFinite(value) ? String(value) : EMPTY_VALUE;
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
  if (!isObject(data)) return { ...DEFAULT_SHARED_DATA };

  return {
    ...data,
    [AMOUNT_FIELD]: normalizeInputValue(data[AMOUNT_FIELD]),
    [RATE_FIELD]: normalizeInputValue(data[RATE_FIELD]),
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
      0,
      MAX_MONTHS,
    ),
  };
}

function getAccumulationResult(sharedData, paymentCount) {
  const principal = parseAmount(sharedData[AMOUNT_FIELD]);
  const annualRate = parseAmount(sharedData[RATE_FIELD]);
  const months = parseAmount(paymentCount);
  if (
    principal === null
    || principal < 0
    || annualRate === null
    || annualRate < MIN_RATE
    || annualRate > MAX_RATE
    || months === null
    || !Number.isInteger(months)
    || months < 0
    || months > MAX_MONTHS
  ) {
    return null;
  }

  const result = calculateAccumulation(principal, annualRate, months);
  return Number.isFinite(result.increase) && Number.isFinite(result.amount)
    ? result
    : null;
}

function AccumulationTool({ sharedData, handleChange }) {
  const safeSharedData = normalizeSharedData(sharedData);
  const [term, setTerm] = useState(() => normalizeTerm(readJson(STORAGE_KEY, {})));

  useEffect(() => {
    writeJson(STORAGE_KEY, term);
  }, [term]);

  const result = useMemo(
    () => getAccumulationResult(safeSharedData, term[PAYMENT_FIELD]),
    [safeSharedData[AMOUNT_FIELD], safeSharedData[RATE_FIELD], term[PAYMENT_FIELD]],
  );

  function updateShared(id, value) {
    if (
      typeof handleChange === 'function'
      && SHARED_DATA_FIELDS.has(id)
      && typeof value === 'string'
    ) {
      handleChange({ ...safeSharedData, [id]: value });
    }
  }

  function updateTerm(id, value) {
    if (typeof value !== 'string') return;

    if (id === YEAR_FIELD) {
      if (value !== EMPTY_VALUE && normalizeIntegerValue(value, 0, MAX_YEARS) === EMPTY_VALUE) return;
      const years = value === EMPTY_VALUE ? null : Number(value);
      setTerm((current) => ({
        ...current,
        [YEAR_FIELD]: value,
        [PAYMENT_FIELD]: years === null ? EMPTY_VALUE : String(years * MONTHS_PER_YEAR),
      }));
      return;
    }

    if (
      id === PAYMENT_FIELD
      && (value === EMPTY_VALUE || normalizeIntegerValue(value, 0, MAX_MONTHS) !== EMPTY_VALUE)
    ) {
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
          data-id={AMOUNT_FIELD}
          title={INITIAL_AMOUNT_TITLE}
          required
          val={safeSharedData[AMOUNT_FIELD]}
          inputChangeHandler={updateShared}
        />
        <div className={classes.form_item}>
          <label>
            {RATE_TITLE}: &nbsp;
            <input
              type="number"
              data-id={RATE_FIELD}
              required
              min={MIN_RATE}
              max={MAX_RATE}
              step={RATE_STEP}
              value={safeSharedData[RATE_FIELD]}
              onChange={(event) => updateShared(RATE_FIELD, event.target.value)}
            />
          </label>
        </div>
        <div className={classes.form_item}>
          <label>
            {YEARS_TITLE}: &nbsp;
            <input
              type="number"
              data-id={YEAR_FIELD}
              min="0"
              max={MAX_YEARS}
              step={INTEGER_STEP}
              value={term[YEAR_FIELD]}
              onChange={(event) => updateTerm(YEAR_FIELD, event.target.value)}
            />
          </label>
        </div>
        <div className={classes.form_item}>
          <label>
            {MONTHS_TITLE}: &nbsp;
            <input
              type="number"
              data-id={PAYMENT_FIELD}
              required
              min="0"
              max={MAX_MONTHS}
              step={INTEGER_STEP}
              value={term[PAYMENT_FIELD]}
              onChange={(event) => updateTerm(PAYMENT_FIELD, event.target.value)}
            />
          </label>
        </div>
        <DataValue
          data-type={INFO_DATA_TYPE}
          title={INCREASE_TITLE}
          id={INCREASE_ID}
          value={result ? formatResult(result.increase) : EMPTY_VALUE}
        />
        <DataValue
          data-type={INFO_DATA_TYPE}
          title={ACCUMULATED_AMOUNT_TITLE}
          id={ACCUMULATED_AMOUNT_ID}
          value={result ? formatResult(result.amount) : EMPTY_VALUE}
        />
        <div className={classes.actions}>
          <button className="hide" type="submit">{SUBMIT_LABEL}</button>
        </div>
        <div className="clearfix" />
      </form>
    </div>
  );
}

export default AccumulationTool;
