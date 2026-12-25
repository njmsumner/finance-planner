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
      <Account num='1' removeAccount={vi.fn()} />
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
});
