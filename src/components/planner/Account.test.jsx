import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Account from './Account.jsx';

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

function renderAccount() {
  render(
    <main>
      <Account num="1" removeAccount={vi.fn()} />
    </main>,
  );
}

describe('Account', () => {
  it('uses defaults when saved account data is malformed', () => {
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
    localStorage.setItem('account1', '{');

    renderAccount();

    expect(screen.getByRole('textbox', { name: 'Account 1 name' })).toHaveValue('');
    expect(screen.getByRole('textbox', { name: 'Account 1 balance' })).toHaveValue('0');
    expect(screen.getByRole('textbox', { name: 'Account 1 save rate' })).toHaveValue('0');
    expect(screen.getByRole('spinbutton', { name: 'Account 1 interest rate' })).toHaveValue(0);
    expect(warning).toHaveBeenCalledOnce();
    expect(JSON.parse(localStorage.getItem('account1'))).toEqual({
      account_name: '',
      balance: '0',
      save_rate: '0',
      interest_rate: '0',
    });
  });

  it('normalizes invalid stored fields while retaining valid values', () => {
    localStorage.setItem(
      'account1',
      JSON.stringify({
        account_name: { value: 'Current' },
        balance: 1250,
        save_rate: null,
        interest_rate: '4.5',
      }),
    );

    renderAccount();

    expect(screen.getByRole('textbox', { name: 'Account 1 name' })).toHaveValue('');
    expect(screen.getByRole('textbox', { name: 'Account 1 balance' })).toHaveValue('1250');
    expect(screen.getByRole('textbox', { name: 'Account 1 save rate' })).toHaveValue('0');
    expect(screen.getByRole('spinbutton', { name: 'Account 1 interest rate' })).toHaveValue(4.5);
  });

  it('explains the starting balance, monthly saving, and interest assumptions', () => {
    renderAccount();

    const balance = screen.getByRole('textbox', { name: 'Account 1 balance' });
    const saveRate = screen.getByRole('textbox', { name: 'Account 1 save rate' });
    const interestRate = screen.getByRole('spinbutton', { name: 'Account 1 interest rate' });

    expect(balance).toHaveAttribute('aria-describedby', 'account1-balance-help account1-balance-tooltip');
    expect(saveRate).toHaveAttribute('aria-describedby', 'account1-save_rate-help account1-save_rate-tooltip');
    expect(interestRate).toHaveAttribute(
      'aria-describedby',
      'account1-interest_rate-help account1-interest_rate-tooltip',
    );
    expect(screen.getByText('Balance on the plan start date.')).toBeVisible();
    expect(screen.getByText('Amount added to this account each month.')).toBeVisible();
    expect(screen.getByText('Annual interest rate for this account.')).toBeVisible();
  });
});
