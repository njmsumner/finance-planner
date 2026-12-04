import { useEffect, useMemo, useState } from 'react';
import NumberInput from '../ui/NumberInput';
import DataValue from '../ui/DataValue';
import { Utils } from '../../utils/utils.js';
import { calculateMortgagePayment, parseAmount } from '../../utils/finance-calculations.js';
import { readJson, writeJson } from '../../utils/storage.js';
import classes from '../planner/Planner.module.css';

const STORAGE_KEY = 'tool_MortgagePayment';
const DEFAULT_TERM = { num_years: '', num_payments: '' };

function MortgagePaymentTool({ sharedData, handleChange }) {
  const [term, setTerm] = useState(() => ({ ...DEFAULT_TERM, ...readJson(STORAGE_KEY, {}) }));

  useEffect(() => {
    writeJson(STORAGE_KEY, term);
  }, [term]);

  const result = useMemo(() => {
    const principal = parseAmount(sharedData.loan_amount);
    const annualRate = parseAmount(sharedData.interest_rate);
    const months = parseAmount(term.num_payments);
    if (principal === null || annualRate === null || months === null || months <= 0) return null;

    try {
      return calculateMortgagePayment(principal, annualRate, months);
    } catch {
      return null;
    }
  }, [sharedData.loan_amount, sharedData.interest_rate, term.num_payments]);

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
        <h3>Mortgage Payment Calculator</h3>
        <NumberInput data-id="loan_amount" title="Initial Loan Amount" required val={sharedData.loan_amount} inputChangeHandler={updateShared} />
        <div className={classes.form_item}>
          <label>
            Interest Rate: &nbsp;
            <input type="number" data-id="interest_rate" required min="0" max="100" step="0.01" value={sharedData.interest_rate} onChange={(event) => updateShared('interest_rate', event.target.value)} />
          </label>
        </div>
        <div className={classes.form_item}>
          <label>
            Mortgage Term Years: &nbsp;
            <input type="number" data-id="num_years" min="0" max="99" step="1" value={term.num_years} onChange={(event) => updateTerm('num_years', event.target.value)} />
          </label>
        </div>
        <div className={classes.form_item}>
          <label>
            Or Mortgage Term Months: &nbsp;
            <input type="number" data-id="num_payments" required min="1" max="999" step="1" value={term.num_payments} onChange={(event) => updateTerm('num_payments', event.target.value)} />
          </label>
        </div>
        <DataValue data-type="info" title="Monthly Payment" id="monthly_payment" value={result ? formatResult(result.monthlyPayment) : ''} />
        <DataValue data-type="info" title="Total Interest" id="total_interest" value={result ? formatResult(result.totalInterest) : ''} />
        <div className={classes.actions}>
          <button className="hide" type="submit">Go</button>
        </div>
        <div className="clearfix" />
      </form>
    </div>
  );
}

export default MortgagePaymentTool;

