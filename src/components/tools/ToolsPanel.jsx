import { useEffect, useState } from 'react';
import MortgagePaymentTool from './MortgagePaymentTool';
import AmortizationTool from './AmortizationTool';
import AccumulationTool from './AccumulationTool';
import { readJson, writeJson } from '../../utils/storage.js';

const STORAGE_KEY = 'tool_Panel';
const DEFAULT_DATA = {
  loan_amount: '',
  interest_rate: '',
  monthly_payment: '',
  amount: '',
  rate: '',
};
const SHARED_DATA_KEYS = Object.keys(DEFAULT_DATA);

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

function ToolsPanel() {
  const [sharedData, setSharedData] = useState(() => normalizeSharedData(readJson(STORAGE_KEY, {})));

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

