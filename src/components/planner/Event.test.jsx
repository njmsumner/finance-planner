import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Event from './Event.jsx';

const EVENT_NUMBER = 1;
const EVENT_STORAGE_KEY = `event${EVENT_NUMBER}`;
const ACCOUNTS = [
  { id: 1, name: 'Current', enabled: true },
  { id: 2, name: 'Savings', enabled: true },
];
const PROPERTIES = [{ id: 1, name: 'House', enabled: true }];
const SAVED_EVENT = {
  event_name: 'Test Event',
  event_date: '2025-02-01',
  event_group: 'account',
  event_type: 'cash_payment',
  event_account_from: '1',
  event_account_to: '1',
  event_amount: '100',
  event_transfer_type: 'send',
  event_property: '1',
  event_interest: '5',
  num_years: '10',
  num_months: '120',
  enabled: true,
};
const EVENT_CONTROLS = [
  ['date input', 'input', 'event_date'],
  ['group dropdown', 'select', 'event_group'],
  ['type dropdown', 'select', 'event_type'],
  ['enabled checkbox', 'input', 'enabled'],
  ['property dropdown', 'select', 'event_property'],
  ['account dropdown', 'select', 'event_account_from'],
  ['destination account dropdown', 'select', 'event_account_to'],
  ['amount input', 'input', 'event_amount'],
  ['transfer type dropdown', 'select', 'event_transfer_type'],
  ['interest rate input', 'input', 'event_interest'],
  ['years input', 'input', 'num_years'],
  ['months input', 'input', 'num_months'],
];

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

function renderEvent(num = EVENT_NUMBER, removeEvent = vi.fn()) {
  localStorage.setItem(`event${num}`, JSON.stringify(SAVED_EVENT));

  const view = render(
    <main>
      <Event num={num} account_names={ACCOUNTS} property_names={PROPERTIES} removeEvent={removeEvent} />
    </main>,
  );

  return { ...view, removeEvent };
}

describe('Event', () => {
  it('renders the event container with its help attribute', () => {
    const { container } = renderEvent();

    const eventPanel = container.querySelector('.panelitem.wide');
    expect(eventPanel).toBeInTheDocument();
    expect(eventPanel).toHaveAttribute('data-help', 'event');
  });

  it('renders the saved event name', () => {
    renderEvent();

    expect(screen.getByRole('textbox', { name: 'Event 1 name' })).toHaveValue(SAVED_EVENT.event_name);
  });

  it.each(EVENT_CONTROLS)('renders the %s', (_description, element, dataId) => {
    const { container } = renderEvent();

    expect(container.querySelector(`${element}[data-id="${dataId}"]`)).toBeInTheDocument();
  });

  it('renders the property options', () => {
    const { container } = renderEvent();

    const propertySelect = container.querySelector('select[data-id="event_property"]');
    expect(Array.from(propertySelect.options, (option) => option.value)).toEqual(['1']);
  });

  it('renders the account options for both account fields', () => {
    const { container } = renderEvent();
    const expectedAccountIds = ACCOUNTS.map(({ id }) => String(id));

    ['event_account_from', 'event_account_to'].forEach((dataId) => {
      const accountSelect = container.querySelector(`select[data-id="${dataId}"]`);
      expect(Array.from(accountSelect.options, (option) => option.value)).toEqual(expectedAccountIds);
    });
  });

  it('saves the monthly repeat option for cash payments only', async () => {
    const { container } = renderEvent();
    const repeatControl = container.querySelector('input[data-id="event_repeat_monthly"]');

    expect(repeatControl).toBeInTheDocument();
    await waitFor(() => expect(repeatControl.closest('li')).not.toHaveClass('hide'));

    fireEvent.click(repeatControl);
    await waitFor(() => {
      expect(JSON.parse(localStorage.getItem(EVENT_STORAGE_KEY))).toMatchObject({ event_repeat_monthly: true });
    });

    fireEvent.change(container.querySelector('select[data-id="event_type"]'), {
      target: { value: 'cash_receipt' },
    });

    expect(repeatControl.closest('li')).toHaveClass('hide');
  });

  it('calls removeEvent when the delete button is clicked', () => {
    const removeEvent = vi.fn();
    renderEvent(EVENT_NUMBER, removeEvent);

    fireEvent.click(screen.getByRole('button', { name: 'Delete event 1' }));

    expect(removeEvent).toHaveBeenCalledOnce();
  });

  it('falls back to defaults for malformed saved data and missing option lists', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    localStorage.setItem(EVENT_STORAGE_KEY, '{');

    render(
      <main>
        <Event num={EVENT_NUMBER} account_names={null} property_names={null} />
      </main>,
    );

    expect(screen.getByRole('textbox', { name: 'Event 1 name' })).toHaveValue('');
    expect(warn).toHaveBeenCalledOnce();
  });

  it('updates the amount label when an event type has a custom description', () => {
    const { container } = renderEvent();
    const eventType = container.querySelector('select[data-id="event_type"]');

    fireEvent.change(eventType, { target: { value: 'change_save_rate' } });

    expect(container.querySelector('input[data-id="event_amount"]')).toHaveAttribute('data-title', 'Change Amount');
  });
});
