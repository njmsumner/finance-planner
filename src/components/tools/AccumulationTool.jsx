import { useEffect, useMemo, useState } from 'react';
import NumberInput from '../ui/NumberInput';
import DataValue from '../ui/DataValue';
import { Utils } from '../../utils/utils.js';
import { calculateAccumulation, parseAmount } from '../../utils/finance-calculations.js';
import { readJson, writeJson } from '../../utils/storage.js';
import classes from '../planner/Planner.module.css';

const STORAGE_KEY = 'tool_Accumulation';
const DEFAULT_TERM = { num_years: '', num_payments: '' };

function AccumulationTool({ sharedData, handleChange }) {
  const [term, setTerm] = useState(() => ({ ...DEFAULT_TERM, ...readJson(STORAGE_KEY, {}) }));

  useEffect(() => {
    writeJson(STORAGE_KEY, term);
  }, [term]);

  const result = useMemo(() => {
    const principal = parseAmount(sharedData.amount);
    const annualRate = parseAmount(sharedData.rate);
    const months = parseAmount(term.num_payments);
    if (principal === null || annualRate === null || months === null || months < 0) return null;

    try {
      return calculateAccumulation(principal, annualRate, months);
    } catch {
      return null;
    }
  }, [sharedData.amount, sharedData.rate, term.num_payments]);

  function updateShared(id, value) {
    handleChange({ ...sharedData, [id]: value });
  }

  function updateTerm(id, value) {
    setTerm((current) => id === 'num_years'
      ? { ...current, num_years: value, num_payments: value ? String(Number(value) * 12) : '' }
      : { ...current, [id]: value });
  }

  function formatResult(value) {
    return value === undefined ? '' : Utils().formatNumber(Math.round(value));
  }

  return (
    <div className="panelitem">
      <form className={classes.form} onSubmit={(event) => event.preventDefault()}>
        <h3>Accumulation Calculator</h3>
        <NumberInput data-id="amount" title="Initial Amount" required val={sharedData.amount} inputChangeHandler={updateShared} />
        <div className={classes.form_item}>
          <label>
            Rate: &nbsp;
            <input type="number" data-id="rate" required min="-100" max="100" step="0.01" value={sharedData.rate} onChange={(event) => updateShared('rate', event.target.value)} />
          </label>
        </div>
        <div className={classes.form_item}>
          <label>
            Years: &nbsp;
            <input type="number" data-id="num_years" min="0" max="99" step="1" value={term.num_years} onChange={(event) => updateTerm('num_years', event.target.value)} />
          </label>
        </div>
        <div className={classes.form_item}>
          <label>
            Or Months: &nbsp;
            <input type="number" data-id="num_payments" required min="0" max="999" step="1" value={term.num_payments} onChange={(event) => updateTerm('num_payments', event.target.value)} />
          </label>
        </div>
        <DataValue data-type="info" title="Increase" id="increase" value={result ? formatResult(result.increase) : ''} />
        <DataValue data-type="info" title="Amount" id="accumulated_amount" value={result ? formatResult(result.amount) : ''} />
        <div className={classes.actions}>
          <button className="hide" type="submit">Go</button>
        </div>
        <div className="clearfix" />
      </form>
    </div>
  );
}

export default AccumulationTool;

