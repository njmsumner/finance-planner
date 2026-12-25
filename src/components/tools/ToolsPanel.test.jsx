import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import ToolsPanel from './ToolsPanel.jsx';

beforeEach(() => localStorage.clear());

async function enterValue(user, input, value) {
  await user.clear(input);
  await user.type(input, value);
}

describe('ToolsPanel mortgage calculator', () => {
  it('shows the correct payment for a zero-interest loan', async () => {
    const user = userEvent.setup();
    render(
      <main>
        <ToolsPanel />
      </main>,
    );

    const form = screen.getByRole('heading', { name: 'Mortgage Payment Calculator' }).closest('form');
    await enterValue(user, within(form).getByLabelText(/Initial Loan Amount/), '12000');
    await enterValue(user, within(form).getByLabelText(/Interest Rate/), '0');
    await enterValue(user, within(form).getByLabelText(/Or Mortgage Term Months/), '12');

    expect(form.querySelector('#monthly_payment')).toHaveValue('1,000');
    expect(form.querySelector('#total_interest')).toHaveValue('0');
  });
});

describe('ToolsPanel amortization calculator', () => {
  it('shows the balance represented by the remaining zero-interest payments', async () => {
    const user = userEvent.setup();
    render(
      <main>
        <ToolsPanel />
      </main>,
    );

    const form = screen.getByRole('heading', { name: 'Amortization Calculator' }).closest('form');
    await enterValue(user, within(form).getByLabelText(/Initial Loan Amount/), '100000');
    await enterValue(user, within(form).getByLabelText(/Interest Rate/), '0');
    await enterValue(user, within(form).getByLabelText(/Monthly Payment/), '1100');
    await enterValue(user, within(form).getByLabelText(/Or Months Remaining/), '12');

    expect(form.querySelector('#amount_paid')).toHaveValue('86,800');
    expect(form.querySelector('#amount_remaining')).toHaveValue('13,200');
  });
});

describe('ToolsPanel accumulation calculator', () => {
  it('shows the compounded balance after two years', async () => {
    const user = userEvent.setup();
    render(
      <main>
        <ToolsPanel />
      </main>,
    );

    const form = screen.getByRole('heading', { name: 'Accumulation Calculator' }).closest('form');
    await enterValue(user, within(form).getByLabelText(/Initial Amount/), '1000');
    await enterValue(user, within(form).getByLabelText(/^Rate/), '12');
    await enterValue(user, within(form).getByLabelText(/Or Months/), '24');

    expect(form.querySelector('#increase')).toHaveValue('254');
    expect(form.querySelector('#accumulated_amount')).toHaveValue('1,254');
  });
});

describe('ToolsPanel default values', () => {
  it('prefills all three calculators on first load', () => {
    render(
      <main>
        <ToolsPanel />
      </main>,
    );

    const mortgageForm = screen.getByRole('heading', { name: 'Mortgage Payment Calculator' }).closest('form');
    const amortizationForm = screen.getByRole('heading', { name: 'Amortization Calculator' }).closest('form');
    const accumulationForm = screen.getByRole('heading', { name: 'Accumulation Calculator' }).closest('form');

    expect(within(mortgageForm).getByLabelText(/Initial Loan Amount/)).toHaveValue('250000');
    expect(within(mortgageForm).getByLabelText(/Interest Rate/)).toHaveValue(4.5);
    expect(within(mortgageForm).getByLabelText(/Mortgage Term Years/)).toHaveValue(25);
    expect(within(mortgageForm).getByLabelText(/Or Mortgage Term Months/)).toHaveValue(300);
    expect(mortgageForm.querySelector('#monthly_payment')).toHaveValue('1,390');

    expect(within(amortizationForm).getByLabelText(/Monthly Payment/)).toHaveValue('1389.58');
    expect(within(amortizationForm).getByLabelText(/Or Months Remaining/)).toHaveValue(300);

    expect(within(accumulationForm).getByLabelText(/Initial Amount/)).toHaveValue('10000');
    expect(within(accumulationForm).getByLabelText(/^Rate/)).toHaveValue(5);
    expect(within(accumulationForm).getByLabelText(/Or Months/)).toHaveValue(120);
    expect(accumulationForm.querySelector('#accumulated_amount')).toHaveValue('16,289');
  });

  it('replaces previously stored blank inputs with defaults once', () => {
    localStorage.setItem(
      'tool_Panel',
      JSON.stringify({
        loan_amount: '',
        interest_rate: '',
        monthly_payment: '',
        amount: '',
        rate: '',
      }),
    );
    localStorage.setItem(
      'tool_MortgagePayment',
      JSON.stringify({
        num_years: '',
        num_payments: '',
      }),
    );
    localStorage.setItem(
      'tool_Amortization',
      JSON.stringify({
        num_years: '',
        num_payments: '',
        start_date: '2026-01-01',
      }),
    );
    localStorage.setItem(
      'tool_Accumulation',
      JSON.stringify({
        num_years: '',
        num_payments: '',
      }),
    );

    render(
      <main>
        <ToolsPanel />
      </main>,
    );

    const mortgageForm = screen.getByRole('heading', { name: 'Mortgage Payment Calculator' }).closest('form');
    const amortizationForm = screen.getByRole('heading', { name: 'Amortization Calculator' }).closest('form');
    const accumulationForm = screen.getByRole('heading', { name: 'Accumulation Calculator' }).closest('form');

    expect(within(mortgageForm).getByLabelText(/Initial Loan Amount/)).toHaveValue('250000');
    expect(within(mortgageForm).getByLabelText(/Mortgage Term Years/)).toHaveValue(25);
    expect(within(amortizationForm).getByLabelText(/Years Remaining/)).toHaveValue(25);
    expect(within(accumulationForm).getByLabelText(/^Years/)).toHaveValue(10);
    expect(localStorage.getItem('tool_defaults_version')).toBe('1');
  });
});

describe('ToolsPanel saved shared data', () => {
  it('uses defaults for invalid field values and preserves valid saved values', () => {
    localStorage.setItem(
      'tool_Panel',
      JSON.stringify({
        loan_amount: { value: '1000' },
        interest_rate: '4.5',
        monthly_payment: null,
        amount: ['1000'],
        rate: '3',
      }),
    );

    render(
      <main>
        <ToolsPanel />
      </main>,
    );

    const mortgageForm = screen.getByRole('heading', { name: 'Mortgage Payment Calculator' }).closest('form');
    const amortizationForm = screen.getByRole('heading', { name: 'Amortization Calculator' }).closest('form');
    const accumulationForm = screen.getByRole('heading', { name: 'Accumulation Calculator' }).closest('form');

    expect(mortgageForm.querySelector('[data-id="loan_amount"]')).toHaveValue('250000');
    expect(mortgageForm.querySelector('[data-id="interest_rate"]')).toHaveValue(4.5);
    expect(amortizationForm.querySelector('[data-id="monthly_payment"]')).toHaveValue('1389.58');
    expect(accumulationForm.querySelector('[data-id="amount"]')).toHaveValue('10000');
    expect(accumulationForm.querySelector('[data-id="rate"]')).toHaveValue(3);
  });
});
