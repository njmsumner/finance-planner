import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ToolsPanel from './ToolsPanel.jsx';

beforeEach(() => localStorage.clear());

describe('ToolsPanel mortgage calculator', () => {
  it('shows the correct payment for a zero-interest loan', async () => {
    const user = userEvent.setup();
    render(
      <main>
        <ToolsPanel />
      </main>,
    );

    const form = screen.getByRole('heading', { name: 'Mortgage Payment Calculator' }).closest('form');
    await user.type(within(form).getByLabelText(/Initial Loan Amount/), '12000');
    await user.type(within(form).getByLabelText(/Interest Rate/), '0');
    await user.type(within(form).getByLabelText(/Or Mortgage Term Months/), '12');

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
    await user.type(within(form).getByLabelText(/Initial Loan Amount/), '100000');
    await user.type(within(form).getByLabelText(/Interest Rate/), '0');
    await user.type(within(form).getByLabelText(/Monthly Payment/), '1100');
    await user.type(within(form).getByLabelText(/Or Months Remaining/), '12');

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
    await user.type(within(form).getByLabelText(/Initial Amount/), '1000');
    await user.type(within(form).getByLabelText(/^Rate/), '12');
    await user.type(within(form).getByLabelText(/Or Months/), '24');

    expect(form.querySelector('#increase')).toHaveValue('254');
    expect(form.querySelector('#accumulated_amount')).toHaveValue('1,254');
  });
});

describe('ToolsPanel saved shared data', () => {
  it('uses defaults for invalid field values and preserves valid saved values', () => {
    localStorage.setItem('tool_Panel', JSON.stringify({
      loan_amount: { value: '1000' },
      interest_rate: '4.5',
      monthly_payment: null,
      amount: ['1000'],
      rate: '3',
    }));

    render(
      <main>
        <ToolsPanel />
      </main>,
    );

    const mortgageForm = screen.getByRole('heading', { name: 'Mortgage Payment Calculator' }).closest('form');
    const amortizationForm = screen.getByRole('heading', { name: 'Amortization Calculator' }).closest('form');
    const accumulationForm = screen.getByRole('heading', { name: 'Accumulation Calculator' }).closest('form');

    expect(mortgageForm.querySelector('[data-id="loan_amount"]')).toHaveValue('');
    expect(mortgageForm.querySelector('[data-id="interest_rate"]')).toHaveValue(4.5);
    expect(amortizationForm.querySelector('[data-id="monthly_payment"]')).toHaveValue('');
    expect(accumulationForm.querySelector('[data-id="amount"]')).toHaveValue('');
    expect(accumulationForm.querySelector('[data-id="rate"]')).toHaveValue(3);
  });
});
