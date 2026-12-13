import { useEffect, useState } from 'react';
import MortgagePaymentTool from './MortgagePaymentTool';
import AmortizationTool from './AmortizationTool';
import AccumulationTool from './AccumulationTool';
import { readJson, writeJson } from '../../utils/storage.js';

const STORAGE_KEY = 'tool_Panel';
const DEFAULTS_VERSION_KEY = 'tool_defaults_version';
const DEFAULTS_VERSION = '1';
const DEFAULT_DATA = {
  loan_amount: '250000',
  interest_rate: '4.5',
  monthly_payment: '1389.58',
  amount: '10000',
  rate: '5',
};
const SHARED_DATA_KEYS = Object.keys(DEFAULT_DATA);
const TERM_DEFAULTS = {
  tool_MortgagePayment: { num_years: '25', num_payments: '300' },
  tool_Amortization: { num_years: '25', num_payments: '300' },
  tool_Accumulation: { num_years: '10', num_payments: '120' },
};

function isDataObject(data) {
  return data !== null && typeof data === 'object' && !Array.isArray(data);
}

function isSharedValue(value) {
  return typeof value === 'string' || (typeof value === 'number' && Number.isFinite(value));
}

function normalizeSharedData(data) {
  if (!isDataObject(data)) return { ...DEFAULT_DATA };

  return SHARED_DATA_KEYS.reduce((normalized, key) => {
    const value = data[key];
    normalized[key] = isSharedValue(value) ? value : DEFAULT_DATA[key];
    return normalized;
  }, {});
}

function initializeSavedDefaults() {
  const sharedData = normalizeSharedData(readJson(STORAGE_KEY, {}));
  if (localStorage.getItem(DEFAULTS_VERSION_KEY) === DEFAULTS_VERSION) return sharedData;

  for (const key of SHARED_DATA_KEYS) {
    if (sharedData[key] === '') sharedData[key] = DEFAULT_DATA[key];
  }

  for (const [storageKey, defaults] of Object.entries(TERM_DEFAULTS)) {
    const savedTerm = readJson(storageKey, {});
    const term = isDataObject(savedTerm) ? { ...savedTerm } : {};
    for (const [field, value] of Object.entries(defaults)) {
      if (term[field] === undefined || term[field] === '') term[field] = value;
    }
    writeJson(storageKey, term);
  }

  localStorage.setItem(DEFAULTS_VERSION_KEY, DEFAULTS_VERSION);
  return sharedData;
}

function ToolsPanel() {
  const [sharedData, setSharedData] = useState(initializeSavedDefaults);

  useEffect(() => {
    writeJson(STORAGE_KEY, sharedData);
  }, [sharedData]);

  function handleChange(nextData) {
    if (!isDataObject(nextData)) return;

    const updates = {};
    for (const key of SHARED_DATA_KEYS) {
      if (Object.prototype.hasOwnProperty.call(nextData, key) && isSharedValue(nextData[key])) {
        updates[key] = nextData[key];
      }
    }

    if (Object.keys(updates).length > 0) {
      setSharedData((currentData) => ({ ...currentData, ...updates }));
    }
  }

  return (
    <div className="toolspanel">
      <div className="panel">
        <MortgagePaymentTool sharedData={sharedData} handleChange={handleChange} />
      </div>
      <div className="panel">
        <AmortizationTool sharedData={sharedData} handleChange={handleChange} />
      </div>
      <div className="panel">
        <AccumulationTool sharedData={sharedData} handleChange={handleChange} />
      </div>
    </div>
  );
}

export default ToolsPanel;

