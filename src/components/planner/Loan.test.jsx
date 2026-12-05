import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Loan from './Loan.jsx';

const accounts = [
  { id: 1, name: 'Current', enabled: true },
  { id: 2, name: 'Savings', enabled: true },
];

beforeEach(() => localStorage.clear());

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
    expect(screen.getByLabelText(/Account From/)).toHaveValue('2');
    expect(screen.getByLabelText(/Monthly Payment/)).toHaveValue('250');
    expect(screen.getByLabelText(/Total Loan Amount/)).toHaveValue('6,000');
  });

  it('recalculates the loan amount from monthly payment and term', async () => {
    const user = userEvent.setup();
    renderLoan();

    await user.type(screen.getByLabelText(/Monthly Payment/), '250');
    await user.type(screen.getByLabelText(/Number of Months/), '24');

    expect(screen.getByLabelText(/Total Loan Amount/)).toHaveValue('6,000');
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
