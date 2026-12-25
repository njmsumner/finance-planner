import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Loan from './Loan.jsx';

const accounts = [
  { id: 1, name: 'Current', enabled: true },
  { id: 2, name: 'Savings', enabled: true },
];

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

function renderLoan(removeLoan = vi.fn()) {
  render(
    <main>
      <Loan num={1} account_names={accounts} removeLoan={removeLoan} />
    </main>,
  );
  return removeLoan;
}

describe('Loan', () => {
  it('loads a saved loan and its selected payment account', () => {
    localStorage.setItem(
      'loan1',
      JSON.stringify({
        loan_name: 'Car loan',
        account_from: '2',
        monthly_payment: '250',
        num_months: '24',
        loan_amount: '6,000',
      }),
    );

    renderLoan();

    expect(screen.getByRole('textbox', { name: 'Loan 1 name' })).toHaveValue('Car loan');
    expect(screen.getByRole('combobox', { name: 'Loan 1 account from' })).toHaveValue('2');
    expect(screen.getByRole('textbox', { name: 'Loan 1 monthly payment' })).toHaveValue('250');
    expect(screen.getByRole('textbox', { name: 'Loan 1 total loan amount' })).toHaveValue('6,000');
  });

  it('falls back to defaults when saved JSON is malformed', () => {
    localStorage.setItem('loan1', '{');
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});

    renderLoan();

    expect(screen.getByRole('textbox', { name: 'Loan 1 name' })).toHaveValue('');
    expect(screen.getByRole('combobox', { name: 'Loan 1 account from' })).toHaveValue('1');
    expect(warning).toHaveBeenCalledWith('Could not load saved loan: loan1', expect.any(SyntaxError));
  });

  it('normalizes invalid saved fields before rendering', () => {
    localStorage.setItem(
      'loan1',
      JSON.stringify({
        loan_name: null,
        account_from: {},
        monthly_payment: 250,
        num_months: [],
        loan_amount: null,
      }),
    );
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});

    renderLoan();

    expect(screen.getByRole('textbox', { name: 'Loan 1 name' })).toHaveValue('');
    expect(screen.getByRole('combobox', { name: 'Loan 1 account from' })).toHaveValue('1');
    expect(screen.getByRole('textbox', { name: 'Loan 1 monthly payment' })).toHaveValue('250');
    expect(screen.getByRole('spinbutton', { name: 'Loan 1 number of months' })).toHaveValue(null);
    expect(screen.getByRole('textbox', { name: 'Loan 1 total loan amount' })).toHaveValue('');
    expect(warning).not.toHaveBeenCalled();
  });

  it('recalculates safely when saved numeric fields are invalid', () => {
    localStorage.setItem(
      'loan1',
      JSON.stringify({
        monthly_payment: '-',
        num_months: 'not-a-number',
      }),
    );

    renderLoan();
    fireEvent.change(screen.getByRole('textbox', { name: 'Loan 1 name' }), {
      target: { value: 'Car loan' },
    });

    expect(screen.getByRole('textbox', { name: 'Loan 1 total loan amount' })).toHaveValue('0');
    expect(JSON.parse(localStorage.getItem('loan1')).loan_amount).toBe('0');
  });

  it('recalculates the loan amount from monthly payment and term', async () => {
    const user = userEvent.setup();
    renderLoan();

    await user.type(screen.getByRole('textbox', { name: 'Loan 1 monthly payment' }), '250');
    await user.type(screen.getByRole('spinbutton', { name: 'Loan 1 number of months' }), '24');

    expect(screen.getByRole('textbox', { name: 'Loan 1 total loan amount' })).toHaveValue('6,000');
    expect(JSON.parse(localStorage.getItem('loan1'))).toMatchObject({
      monthly_payment: '250',
      num_months: '24',
      loan_amount: '6,000',
    });
  });

  it('passes the selected loan id to the remove handler', async () => {
    const user = userEvent.setup();
    const removeLoan = vi.fn();
    renderLoan(removeLoan);

    await user.click(screen.getByRole('button', { name: 'Delete loan 1' }));

    expect(removeLoan).toHaveBeenCalledOnce();
    expect(removeLoan.mock.calls[0][0].target.dataset.id).toBe('1');
  });
});
