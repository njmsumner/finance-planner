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

function ToolsPanel() {
  const [sharedData, setSharedData] = useState(() => ({
    ...DEFAULT_DATA,
    ...readJson(STORAGE_KEY, {}),
  }));

  useEffect(() => {
    writeJson(STORAGE_KEY, sharedData);
  }, [sharedData]);

  function handleChange(nextData) {
    setSharedData((currentData) => ({ ...currentData, ...nextData }));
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

