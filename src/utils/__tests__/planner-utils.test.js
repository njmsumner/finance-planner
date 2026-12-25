import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PlannerUtils } from '../planner-utils.js';

let main;

beforeEach(() => {
  localStorage.clear();
  main = document.createElement('main');
  document.body.appendChild(main);
});

afterEach(() => {
  main.remove();
});

describe('PlannerUtils browser storage', () => {
  it('cleans transient data while preserving saved plans and calculator preferences', () => {
    localStorage.setItem('cfg_Saved', 'plan');
    localStorage.setItem('tool_Mortgage', 'calculator');
    localStorage.setItem('sortOrder', 'startdate');
    localStorage.setItem('user', 'current plan');

    expect(PlannerUtils().getStorageUsage()).toBe(35);
    PlannerUtils().deleteStorageItem('user');
    PlannerUtils().deleteStorageItem('missing');
    PlannerUtils().cleanStorage();

    expect(Object.keys({ ...localStorage }).sort()).toEqual(['cfg_Saved', 'sortOrder', 'tool_Mortgage']);
  });

  it('gets and sets the current plan name and config items', () => {
    expect(PlannerUtils().getPlanName()).toBe('Results');
    localStorage.setItem('user', JSON.stringify({ scenario_name: 'Retirement' }));
    expect(PlannerUtils().getPlanName()).toBe('Retirement');
    localStorage.setItem('user', JSON.stringify({ scenario_name: '' }));
    expect(PlannerUtils().getPlanName()).toBe('Results');

    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    localStorage.setItem('account1', 'old');
    localStorage.setItem('account2', 'old');
    PlannerUtils().saveConfigItem({ account1: { balance: 100 } }, [1, 2], 'account');

    expect(JSON.parse(localStorage.getItem('account1'))).toEqual({
      balance: 100,
    });
    expect(localStorage.getItem('account2')).toBeNull();
    expect(warn).toHaveBeenCalledWith('saveConfigItem: account 2 not found in jsondata');

    expect(PlannerUtils().appendConfigItem([1], 'account', {})).toEqual({
      account1: { balance: 100 },
    });
  });

  it('falls back to the default plan name when saved user data is invalid', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    localStorage.setItem('user', '{');
    expect(PlannerUtils().getPlanName()).toBe('Results');
    expect(warn).toHaveBeenCalledWith(
      'Could not parse saved user settings for the plan name.',
      expect.any(SyntaxError),
    );

    localStorage.setItem('user', JSON.stringify({ scenario_name: 42 }));
    expect(PlannerUtils().getPlanName()).toBe('Results');
    expect(warn).toHaveBeenCalledWith('Saved user settings contain an invalid plan name.');

    warn.mockRestore();
  });
});

describe('PlannerUtils DOM helpers', () => {
  it('formats displayed values, updates status and manages warnings', () => {
    main.innerHTML = `
      <input id="total_balance" aria-label="Total balance">
      <input id="total_months" aria-label="Total months">
      <input id="final_total" aria-label="Final total" data-prefix="currency">
      <form id="form1">
        <input aria-label="Account balance" data-key="account1" data-id="balance" data-prefix="currency">
        <input aria-label="Account enabled" data-key="account1" data-id="enabled">
      </form>
      <div id="statusbar"></div>
      <div id="warning" class="error_message hide"></div>
      <div id="react_warning" class="error_message" data-react-managed="true">State-owned error</div>
    `;
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    PlannerUtils().setDataVal({ total_balance: 1234 }, 'total_balance');
    PlannerUtils().setDataVal({}, 'not-present');
    PlannerUtils().setDataValEx('total_months', 12);
    PlannerUtils().setDataValEx('final_total', 9000);
    PlannerUtils().setDataValEx('not-present', 1);
    PlannerUtils().setDataValNew('account1', 'balance', 500);
    PlannerUtils().setDataValNew('account1', 'enabled', 'yes');
    PlannerUtils().setDataValNew('account2', 'balance', 1);
    PlannerUtils().setStatusText('Saved');

    expect(main.querySelector('#total_balance').value).toBe('£1,234');
    expect(main.querySelector('#total_months').value).toBe('12');
    expect(main.querySelector('#final_total').value).toBe('£9000');
    expect(main.querySelector('[data-id="balance"]').value).toBe('£500');
    expect(main.querySelector('[data-id="enabled"]').value).toBe('yes');
    expect(PlannerUtils().getStatusText()).toBe('Saved');
    expect(main.querySelector('#statusbar')).toHaveAttribute('role', 'status');
    expect(main.querySelector('#statusbar')).toHaveAttribute('aria-live', 'polite');
    PlannerUtils().setStatusText('Failed: calculation blocked');
    expect(main.querySelector('#statusbar')).toHaveAttribute('role', 'alert');
    expect(main.querySelector('#statusbar')).toHaveAttribute('aria-live', 'assertive');
    expect(PlannerUtils().getStatusText()).toBe('Failed: calculation blocked');
    expect(warn).toHaveBeenCalledWith('setDataVal could not select element id=not-present');
    expect(warn).toHaveBeenCalledWith('setDataValNew could not select element key=account2, id=balance, val=1');

    expect(PlannerUtils().addWarning('warning', 'Amount required')).toBe(false);
    expect(main.querySelector('#warning').textContent).toBe('Amount required');
    expect(main.querySelector('#warning').classList.contains('hide')).toBe(false);
    expect(main.querySelector('#warning')).toHaveAttribute('role', 'alert');
    expect(main.querySelector('#warning')).toHaveAttribute('aria-live', 'assertive');
    PlannerUtils().clearWarnings();
    expect(main.querySelector('#warning').textContent).toBe('');
    expect(main.querySelector('#warning').classList.contains('hide')).toBe(true);
    expect(main.querySelector('#react_warning').textContent).toBe('State-owned error');
  });

  it('reveals detail rows and exports the results HTML', () => {
    main.innerHTML = `
      <div id="results">
        <table><tr class="detail"><td>Hidden row</td></tr></table>
      </div>
    `;
    const openedWindow = { document: { body: { innerHTML: '' } } };
    const open = vi.spyOn(window, 'open').mockReturnValue(openedWindow);

    PlannerUtils().viewDetails();
    PlannerUtils().exportHtml();

    expect(main.querySelector('tr').classList.contains('detail')).toBe(false);
    expect(main.querySelector('tr').classList.contains('detail_show')).toBe(true);
    expect(openedWindow.document.body.innerHTML).toContain('Hidden row');
    expect(openedWindow.document.body.innerHTML).toContain(
      '<style>th {text-align: left; white-space: nowrap;} </style>',
    );
    expect(open).toHaveBeenCalledWith('', 'Results', expect.stringContaining(`width=${window.innerWidth - 120}`));
  });
});

describe('PlannerUtils event descriptions', () => {
  it('selects an event name and the affected account, property and amount', () => {
    const event = {
      event_type: 'cash_transfer',
      event_account_from: '1',
      event_account_to: '2',
      event_amount: 1234,
    };

    expect(PlannerUtils().getAffected(event, 'account')).toBe('2');
    expect(PlannerUtils().getAffected(event, 'account_from')).toBe('1');
    expect(PlannerUtils().getAffected(event, 'property')).toBe('');
    expect(PlannerUtils().getAffected(event, 'amount')).toBe('1,234');
    expect(PlannerUtils().getAffected({ event_type: 'unknown' }, 'account')).toBe('');
    expect(
      PlannerUtils().getEventName({
        event_name: '  My Event ',
        event_desc: ' £5',
      }),
    ).toBe('My Event   £5');
    expect(
      PlannerUtils().getEventName({
        event_type_name: 'Payment',
        event_desc: '',
      }),
    ).toBe('Payment');
  });

  it('formats target amounts from the event amount field', () => {
    const event = { event_type: 'target_total', event_amount: 100_000 };

    expect(PlannerUtils().getAffected(event, 'amount')).toBe('100,000');
    expect(PlannerUtils().getEventWithDesc(event, [], [], 'num')).toMatchObject({
      event_type_name: 'Target Total',
      event_desc: '£100,000',
    });
  });

  it.each([
    [
      {
        event_type: 'stop_payment_plan',
        event_account_from: '1',
        event_amount: 500,
      },
      [{ type: 'account', num: '1', account_name: 'Current' }],
      [],
      { event_type_name: 'Stop Payment Plan', event_desc: 'Current £500' },
    ],
    [
      { event_type: 'target_property_own', event_property: '1' },
      [],
      [{ type: 'property', num: '1', property_name: 'Home' }],
      { event_type_name: 'Target Property Own', event_desc: 'Home ' },
    ],
  ])('builds a clean description for %s events', (event, accounts, properties, expected) => {
    const result = PlannerUtils().getEventWithDesc(event, accounts, properties, 'num');

    expect(result).toMatchObject(expected);
    expect(result.event_desc).not.toContain('[object Object]');
  });

  it('builds named descriptions for account events and transfers', () => {
    const accounts = [
      { type: 'account', num: '1', account_name: 'Current' },
      { type: 'account', num: '2', account_name: 'Savings' },
    ];
    const payment = PlannerUtils().getEventWithDesc(
      {
        event_type: 'cash_payment',
        event_account_from: '1',
        event_amount: 500,
      },
      accounts,
      [],
      'num',
    );
    const transfer = PlannerUtils().getEventWithDesc(
      {
        event_type: 'cash_transfer',
        event_account_from: 'All',
        event_account_to: '2',
        event_transfer_type: 'keep',
        event_amount: 25,
      },
      accounts,
      [],
      'num',
    );
    const unchanged = { event_type: '', event_desc: 'unchanged' };

    expect(payment).toMatchObject({
      event_type_name: 'Cash Payment',
      event_desc: 'Current £500',
    });
    expect(transfer).toMatchObject({
      event_type_name: 'Cash Transfer',
      event_desc: 'All to Savings Keep £25',
    });
    expect(PlannerUtils().getEventWithDesc(unchanged, [], [], 'num')).toBe(unchanged);
    expect(
      PlannerUtils().getEventWithDesc({ event_type: 'cash_payment', event_amount: 10 }, null, [], 'num').event_desc,
    ).toBe('£10');
  });

  it('loads events in date order and inserts payment-plan stop events when requested', () => {
    localStorage.setItem('advanced', JSON.stringify({ events: [2, 1] }));
    localStorage.setItem(
      'event1',
      JSON.stringify({
        event_num: 1,
        event_type: 'start_payment_plan',
        event_date: '2025-01-31',
        num_months: 2,
      }),
    );
    localStorage.setItem(
      'event2',
      JSON.stringify({
        event_num: 2,
        event_type: 'cash_payment',
        event_date: '2025-02-15',
      }),
    );

    const withoutStop = PlannerUtils().loadEventData(false);
    expect(withoutStop.map(({ event_num }) => event_num)).toEqual([1, 2]);

    const withStop = PlannerUtils().loadEventData(true);
    expect(withStop.map(({ event_num }) => event_num)).toEqual([1, 2, -1]);
    expect(withStop[2]).toMatchObject({
      event_type: 'stop_payment_plan',
      event_type_name: 'Stop Payment Plan',
      event_date: '2025-03-31',
      complete: false,
    });
    expect(JSON.parse(localStorage.getItem('advanced')).events).toEqual([1, 2, -1]);
  });

  it('returns no events without advanced data and warns about missing event records', () => {
    expect(PlannerUtils().loadEventData(false)).toEqual([]);
    localStorage.setItem('advanced', JSON.stringify({ events: [7] }));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    expect(PlannerUtils().loadEventData(false)).toEqual([]);
    expect(warn).toHaveBeenCalledWith('Could not load event 7');
  });
});

describe('PlannerUtils naming and loan helpers', () => {
  it('formats item names and account/property descriptions', () => {
    expect(
      PlannerUtils().getItemName({
        type: 'account',
        account_name: 'Current',
        num: 1,
      }),
    ).toBe('Current');
    expect(PlannerUtils().getItemName({ type: 'loan', loan_name: '', num: 2 })).toBe('Loan 2');
    expect(
      PlannerUtils().getItemName({
        type: 'property',
        property_name: 'Home',
        num: 1,
      }),
    ).toBe('Home');
    expect(PlannerUtils().getItemName({ name: 'Rent', num: 3 })).toBe('Rent');
    expect(PlannerUtils().getItemName(null)).toBe('Event undefined');

    const items = {
      account1: { account_name: 'Current' },
      account2: { account_name: '' },
    };
    expect(PlannerUtils().createNamesDesc(items, [1, 2], 'account', 'accounts', 'account_name')).toBe(
      'Current, Account 2',
    );
    expect(
      PlannerUtils().createNamesDesc({ account1: { account_name: '' } }, [1], 'account', 'accounts', 'account_name'),
    ).toBe('1 account');
    expect(PlannerUtils().createNamesDesc({}, [], 'account', 'accounts', 'account_name')).toBe('');
  });

  it('creates names lists from stored account records and computes loan rates', () => {
    localStorage.setItem('account1', JSON.stringify({ account_name: 'Current', enabled: true }));
    expect(PlannerUtils().createNamesList([1, 2], 'account', 'account_name')).toEqual([
      { id: 1, name: 'Current', enabled: true },
    ]);

    const loan = {
      loan_amount: 100_000,
      monthly_payment: 700,
      interest_rate: 6,
    };
    expect(PlannerUtils().getLoanRates(loan)).toEqual({
      loan_amount: 100_000,
      monthly_payment: 700,
      interest_rate: 6,
      interest_year: 6000,
      repayment_month: 200,
      interest_month: 500,
      repayment_year: 2400,
    });
    const zeroRate = {
      loan_amount: 100,
      monthly_payment: 10,
      interest_rate: 0,
    };
    expect(PlannerUtils().getLoanRates(zeroRate)).toBe(zeroRate);
  });
});
