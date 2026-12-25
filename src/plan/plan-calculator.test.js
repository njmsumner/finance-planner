import { describe, expect, it } from 'vitest';
import { calculatePlan, calculatePlanWithDetails } from './plan-calculator.js';

const savedPlan = {
  user: {
    safe_name: 'Household',
    scenario_name: 'Household plan',
    startdate: '2025-01-01',
    max_months: 1,
    max_years: 0,
    accounts: [1],
    loans: [],
    properties: [],
    events: [],
  },
  account1: {
    account_name: 'Current',
    balance: '1,000.00',
    save_rate: '100',
    interest_rate: '0',
  },
};

function addEvent(plan, event) {
  const input = structuredClone(plan);
  input.user.events = [1];
  input.event1 = { event_num: 1, event_date: '2024-12-31', ...event };
  return input;
}

describe('saved-plan calculation API', () => {
  it('calculates one saved plan and returns the results export format', () => {
    const result = calculatePlan(savedPlan);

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
        months: 1,
        startTotal: 1000,
        finalTotal: 1100,
        cashGain: 100,
        netWorthGain: 100,
      },
      monthlyResults: [
        { month: 0, totals: { cashBalance: 1000, monthlySavings: 100 } },
        { month: 1, totals: { cashBalance: 1100, monthlySavings: 100 } },
      ],
    });
    expect(JSON.parse(JSON.stringify(result))).toEqual(result);
  });

  it('accepts JSON text and returns monthly calculation data for the UI', () => {
    const details = calculatePlanWithDetails(JSON.stringify(savedPlan), 0);

    expect(details.results.monthlyResults).toHaveLength(1);
    expect(details.monthlyData[0].accounts[0]).toMatchObject({
      account_name: 'Current',
      balance: 1000,
    });
  });

  it('applies saved events during the matching monthly calculation', () => {
    const plan = structuredClone(savedPlan);
    plan.user.events = [1];
    plan.event1 = {
      event_num: 1,
      event_name: 'Salary',
      event_date: '2025-01-02',
      event_type: 'cash_receipt',
      event_account_to: '1',
      event_amount: '250',
    };

    const result = calculatePlan(plan);

    expect(result.monthlyResults[0].accounts[0].balance).toBe(1000);
    expect(result.monthlyResults[1].accounts[0].balance).toBe(1350);
    expect(result.monthlyResults[1].messages).toContainEqual(
      expect.objectContaining({
        type: 'event',
        text: 'Salary Current £250',
        date: '02/01/2025',
      }),
    );
  });

  it('updates property value, equity, loan-to-value, and mortgage repayment per month', () => {
    const plan = structuredClone(savedPlan);
    plan.user.properties = [1];
    plan.property1 = {
      enabled: true,
      property_name: 'Home',
      property_value: '10000',
      loan_amount: '9000',
      monthly_payment: '100',
      interest_rate: '12',
      appreciation_rate: '0',
    };

    const result = calculatePlan(plan);
    const [initialProperty, nextMonthProperty] = result.monthlyResults.map((month) => month.properties[0]);

    expect(initialProperty).toMatchObject({
      value: 10000,
      mortgageBalance: 9000,
      equity: 1000,
      loanToValuePercent: 90,
    });
    expect(nextMonthProperty).toMatchObject({
      value: 10000,
      mortgageBalance: 8990,
      equity: 1010,
      monthlyCost: 90,
    });
    expect(result.monthlyResults[1].totals.monthlyMortgageRepayment).toBe(10);
  });

  it('clears unpurchased property values in the initial month', () => {
    const plan = structuredClone(savedPlan);
    plan.user.properties = [1];
    plan.property1 = {
      enabled: false,
      property_name: 'Future home',
      property_value: '10000',
      loan_amount: '8000',
      monthly_payment: '100',
      interest_rate: '5',
      appreciation_rate: '2',
    };

    const result = calculatePlanWithDetails(plan, 0);

    expect(result.monthlyData[0].properties[0]).toMatchObject({
      property_value: 0,
      loan_amount: 0,
      monthly_payment: 0,
      equity: 0,
      ltv: 0,
    });
  });

  it.each([
    ['target_total', 'Target Total amount must be greater than 0'],
    ['target_total_balance', 'Target Total Balance amount must be greater than 0'],
  ])('returns a calculation failure for an invalid %s event', (eventType, message) => {
    const result = calculatePlan(addEvent(savedPlan, { event_type: eventType, event_amount: '0' }));

    expect(result.status).toEqual({ state: 'failed', message });
    expect(result.monthlyResults[0].messages[0]).toMatchObject({
      type: 'error',
      text: message,
    });
  });

  it('reports a valid target as informational without failing the calculation', () => {
    const result = calculatePlan(addEvent(savedPlan, { event_type: 'target_total', event_amount: '500' }));

    expect(result.status.state).toBe('success');
    expect(result.monthlyResults[0].messages).toContainEqual(
      expect.objectContaining({ type: 'info', text: 'Target Total £500' }),
    );
  });

  it('checks total targets against current net worth including property equity', () => {
    const plan = structuredClone(savedPlan);
    plan.user.events = [1, 2];
    plan.event1 = {
      event_num: 1,
      event_date: '2025-01-02',
      event_type: 'cash_receipt',
      event_account_to: '1',
      event_amount: '1000',
    };
    plan.event2 = {
      event_num: 2,
      event_date: '2025-01-02',
      event_type: 'target_total',
      event_amount: '3500',
    };
    plan.user.properties = [1];
    plan.property1 = {
      enabled: true,
      property_name: 'Home',
      property_value: '10000',
      loan_amount: '8000',
      monthly_payment: '0',
      interest_rate: '0',
      appreciation_rate: '0',
    };

    const result = calculatePlan(plan);

    expect(result.status.state).toBe('success');
    expect(result.monthlyResults[1].messages).toContainEqual(
      expect.objectContaining({ type: 'info', text: 'Target Total £3,500' }),
    );
  });

  it('reports a remortgage against an already-settled property without throwing', () => {
    const plan = addEvent(savedPlan, {
      event_type: 'remortgage',
      event_property: '1',
      event_interest: '5',
      num_years: '10',
    });
    plan.user.properties = [1];
    plan.property1 = {
      enabled: true,
      property_name: 'Home',
      property_value: '100000',
      loan_amount: '0',
      monthly_payment: '0',
      interest_rate: '0',
      appreciation_rate: '0',
    };

    const result = calculatePlan(plan);

    expect(result.status.state).toBe('failed');
    expect(result.status.message).toMatch(/Mortgage already settled Home/);
  });

  it('rejects arrays and plans without the saved-plan name', () => {
    expect(() => calculatePlan([savedPlan])).toThrow(/plan object/i);
    expect(() => calculatePlan({ user: {} })).toThrow(/safe_name/i);
  });
});
