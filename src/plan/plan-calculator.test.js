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

  it('repeats monthly cash payments through the plan horizon using the original day of month', () => {
    const plan = structuredClone(savedPlan);
    plan.user.max_months = 3;
    plan.user.events = [1];
    plan.event1 = {
      event_num: 1,
      event_name: 'Subscription',
      event_date: '2025-01-31',
      event_type: 'cash_payment',
      event_account_from: '1',
      event_amount: '200',
      event_repeat_monthly: true,
    };

    const result = calculatePlan(plan);

    expect(result.monthlyResults.map(({ accounts }) => accounts[0].balance)).toEqual([1000, 900, 800, 700]);
    expect(
      result.monthlyResults.slice(1).map(({ messages }) => messages.find(({ type }) => type === 'event')?.date),
    ).toEqual(['31/01/2025', '28/02/2025', '31/03/2025']);
  });

  it('does not repeat other event types even when monthly repeat metadata is present', () => {
    const plan = structuredClone(savedPlan);
    plan.user.max_months = 3;
    plan.user.events = [1];
    plan.event1 = {
      event_num: 1,
      event_date: '2025-01-02',
      event_type: 'cash_receipt',
      event_account_to: '1',
      event_amount: '250',
      event_repeat_monthly: true,
    };

    const result = calculatePlan(plan);

    expect(result.monthlyResults.map(({ accounts }) => accounts[0].balance)).toEqual([1000, 1350, 1450, 1550]);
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

  it('defaults missing legacy account amounts and rates while discovering numbered accounts', () => {
    const plan = structuredClone(savedPlan);
    delete plan.user.accounts;
    delete plan.account1.balance;
    plan.account1.save_rate = '';
    plan.account1.interest_rate = null;

    const { monthlyData } = calculatePlanWithDetails(plan, 0);

    expect(monthlyData[0].accounts[0]).toMatchObject({
      balance: 0,
      save_rate: 0,
      interest_rate: 0,
    });
    expect(monthlyData[0].total_balance).toBe(0);
  });

  it('transfers cash from one account and preserves the remaining balance for keep transfers', () => {
    const plan = structuredClone(savedPlan);
    plan.user.accounts = [1, 2];
    plan.account2 = {
      account_name: 'Reserve',
      balance: '500',
      save_rate: '0',
      interest_rate: '0',
    };
    plan.user.events = [1];
    plan.event1 = {
      event_num: 1,
      event_date: '2025-01-02',
      event_type: 'cash_transfer',
      event_account_to: '1',
      event_account_from: '2',
      event_transfer_type: 'keep',
      event_amount: '100',
    };

    const { monthlyData } = calculatePlanWithDetails(plan, 1);

    expect(monthlyData[1].accounts.map(({ balance }) => balance)).toEqual([1500, 100]);
  });

  it('transfers a fixed amount between accounts', () => {
    const plan = structuredClone(savedPlan);
    plan.user.accounts = [1, 2];
    plan.account2 = {
      account_name: 'Reserve',
      balance: '500',
      save_rate: '0',
      interest_rate: '0',
    };
    plan.user.events = [1];
    plan.event1 = {
      event_num: 1,
      event_date: '2025-01-02',
      event_type: 'cash_transfer',
      event_account_to: '1',
      event_account_from: '2',
      event_amount: '200',
    };

    const { monthlyData } = calculatePlanWithDetails(plan, 1);

    expect(monthlyData[1].accounts.map(({ balance }) => balance)).toEqual([1300, 300]);
  });

  it('transfers cash from all other accounts into the selected account', () => {
    const plan = structuredClone(savedPlan);
    plan.user.accounts = [1, 2, 3];
    plan.account2 = {
      account_name: 'Reserve',
      balance: '500',
      save_rate: '0',
      interest_rate: '0',
    };
    plan.account3 = {
      account_name: 'Savings',
      balance: '300',
      save_rate: '0',
      interest_rate: '0',
    };
    plan.user.events = [1];
    plan.event1 = {
      event_num: 1,
      event_date: '2025-01-02',
      event_type: 'cash_transfer',
      event_account_to: '1',
      event_account_from: 'All',
      event_transfer_type: 'keep',
      event_amount: '100',
    };

    const { monthlyData } = calculatePlanWithDetails(plan, 1);

    expect(monthlyData[1].accounts.map(({ balance }) => balance)).toEqual([1700, 100, 100]);
  });

  it('completes a loan when scheduled repayments clear the balance', () => {
    const plan = structuredClone(savedPlan);
    plan.user.loans = [1];
    plan.loan1 = {
      loan_name: 'Car loan',
      account_from: '1',
      monthly_payment: '50',
      num_months: '1',
      loan_amount: '50',
    };

    const { monthlyData } = calculatePlanWithDetails(plan, 1);

    expect(monthlyData[0].loans[0].loan_amount).toBe(50);
    expect(monthlyData[1].loans[0]).toMatchObject({
      loan_amount: 0,
      monthly_payment: 0,
      loan_complete: true,
    });
    expect(monthlyData[1].accounts[0].save_rate).toBe(150);
    expect(monthlyData[1].messages).toContainEqual(
      expect.objectContaining({ msgType: 'info', msg: 'Loan Complete Car loan' }),
    );
  });

  it('completes a mortgage after scheduled and additional repayments', () => {
    const plan = structuredClone(savedPlan);
    plan.user.properties = [1];
    plan.property1 = {
      enabled: true,
      property_name: 'Home',
      property_value: '10000',
      loan_amount: '100',
      monthly_payment: '100',
      interest_rate: '12',
      appreciation_rate: '0',
      monthly_overpayment: '20',
    };

    const { monthlyData } = calculatePlanWithDetails(plan, 2);

    expect(monthlyData[1].properties[0]).toMatchObject({
      loan_amount: 0,
      monthly_payment: 0,
      monthly_overpayment: 0,
      months_to_0: 1,
    });
    expect(monthlyData[1].accounts[0].save_rate).toBe(220);
    expect(monthlyData[1].messages).toContainEqual(
      expect.objectContaining({ msgType: 'info', msg: 'Mortgage Complete Home' }),
    );
  });

  it.each([
    [
      'monetary',
      (plan) => {
        plan.account1.balance = 'not money';
      },
      /monetary and duration values/,
    ],
    [
      'rate',
      (plan) => {
        plan.account1.interest_rate = 'not a rate';
      },
      /interest and appreciation rates/,
    ],
  ])('rejects non-numeric saved-plan %s values', (_field, updatePlan, expectedMessage) => {
    const plan = structuredClone(savedPlan);
    updatePlan(plan);

    expect(() => calculatePlan(plan)).toThrow(expectedMessage);
  });

  it('rejects negative plan durations', () => {
    const plan = structuredClone(savedPlan);
    plan.user.max_months = -1;

    expect(() => calculatePlan(plan)).toThrow(/Plan durations must be non-negative whole numbers/);
  });

  it.each([-1, 0.5])('rejects invalid calculation month limit %s', (monthLimit) => {
    expect(() => calculatePlanWithDetails(savedPlan, monthLimit)).toThrow(/monthLimit must be a non-negative integer/);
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
