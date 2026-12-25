import { describe, expect, it, vi } from 'vitest';
import { createResultsExport, downloadResultsExport } from './results-export.js';

const dataStart = {
  counter: 0,
  newDate: '01/01/2025',
  total: 1000,
  total_balance: 900,
  total_debt: 200,
  total_value: 500,
  total_equity: 300,
  total_save: 100,
  gain_month: 100,
  accounts: [
    {
      num: '1',
      account_name: 'Current',
      balance: 900,
      save_rate: 100,
      interest_rate: 2,
    },
  ],
  loans: [{ num: '1', loan_name: 'Loan', loan_amount: 200, monthly_payment: 50 }],
  properties: [
    {
      num: '1',
      property_name: 'Home',
      property_value: 500,
      loan_amount: 200,
      equity: 300,
    },
  ],
  messages: [],
  failedMsg: '',
};

const dataEnd = {
  ...dataStart,
  counter: 1,
  newDate: '01/02/2025',
  total: 1100,
  total_balance: 1000,
  accounts: [{ ...dataStart.accounts[0], balance: 1000 }],
  gain_month: 100,
};

describe('structured results export', () => {
  it('builds versioned JSON with summary and monthly financial results', () => {
    const result = createResultsExport({
      planName: 'Household plan',
      dataStart,
      dataEnd,
      monthlyResults: [dataStart, dataEnd],
    });

    expect(result).toMatchObject({
      format: 'finance-planner-results',
      version: 1,
      plan: {
        name: 'Household plan',
        startDate: '01/01/2025',
        endDate: '01/02/2025',
      },
      status: { state: 'success', message: null },
      summary: {
        currency: 'GBP',
        startTotal: 1000,
        finalTotal: 1100,
        cashGain: 100,
        equityGain: 0,
        netWorthGain: 100,
        averageMonthlyGain: 100,
        months: 1,
      },
      monthlyResults: [
        {
          month: 0,
          date: '01/01/2025',
          totals: {
            cashBalance: 900,
            debtBalance: 200,
            propertyValue: 500,
            propertyEquity: 300,
            netWorth: 1000,
            monthlySavings: 100,
            monthlyGain: 100,
          },
          accounts: [
            {
              id: '1',
              name: 'Current',
              balance: 900,
              monthlySavings: 100,
              annualInterestRatePercent: 2,
            },
          ],
          loans: [{ id: '1', name: 'Loan', balance: 200, monthlyPayment: 50 }],
          properties: [
            {
              id: '1',
              name: 'Home',
              value: 500,
              mortgageBalance: 200,
              equity: 300,
            },
          ],
          messages: [],
        },
        { month: 1, date: '01/02/2025', totals: { netWorth: 1100 } },
      ],
    });

    expect(JSON.parse(JSON.stringify(result))).toEqual(result);
  });

  it('retains partial monthly data and reports failed calculations', () => {
    const failedData = { ...dataEnd, failedMsg: 'Overdrawn Current' };
    const result = createResultsExport({
      planName: 'Household plan',
      dataStart,
      dataEnd: failedData,
      monthlyResults: [dataStart, failedData],
    });

    expect(result.status).toEqual({
      state: 'failed',
      message: 'Overdrawn Current',
    });
    expect(result.monthlyResults).toHaveLength(2);
    expect(result.summary.finalTotal).toBe(1100);
  });

  it('rounds exported monetary values to two decimal places', () => {
    const imprecise = {
      ...dataStart,
      total: 66672.57999999997,
      total_balance: 66672.57999999997,
      accounts: [{ ...dataStart.accounts[0], balance: 66672.57999999997 }],
    };
    const result = createResultsExport({
      planName: 'Household plan',
      dataStart: imprecise,
      dataEnd: imprecise,
      monthlyResults: [imprecise],
    });

    expect(result.summary.startTotal).toBe(66672.58);
    expect(result.monthlyResults[0].totals.cashBalance).toBe(66672.58);
    expect(result.monthlyResults[0].accounts[0].balance).toBe(66672.58);
  });

  it('downloads JSON with a JSON content type and a descriptive filename', () => {
    const triggerDownload = vi.fn();
    const data = createResultsExport({
      planName: 'Household plan',
      dataStart,
      dataEnd,
      monthlyResults: [dataStart, dataEnd],
    });

    downloadResultsExport(data, triggerDownload);

    expect(triggerDownload).toHaveBeenCalledOnce();
    const [contentType, content, filename] = triggerDownload.mock.calls[0];
    expect(contentType).toBe('application/json');
    expect(filename).toMatch(/^export_results_\d{4}-\d{2}-\d{2}\.json$/);
    expect(JSON.parse(content)).toEqual(data);
  });
});
