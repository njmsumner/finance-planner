import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import PlannerAdvanced from './PlannerAdvanced.jsx';

beforeEach(() => {
  localStorage.clear();
  document.body.innerHTML = '';
});

function saveEvents(events) {
  localStorage.setItem('advanced', JSON.stringify({ events: events.map(({ event_num }) => event_num) }));
  for (const event of events) {
    localStorage.setItem('event' + event.event_num, JSON.stringify(event));
  }
}

function createEvent(event_num, event_type, values = {}) {
  return {
    event_num,
    event_type,
    event_date: '2025-01-01',
    enabled: true,
    ...values,
  };
}

describe('PlannerAdvanced', () => {
  it.each(['', '0', '-1', 'invalid'])('rejects a non-positive or invalid amount (%s)', (amount) => {
    saveEvents([createEvent(1, 'cash_payment', { event_amount: amount })]);
    document.body.innerHTML = '<main><div id="event_message1" class="hide"></div></main>';
    const planner = new PlannerAdvanced({});

    expect(planner.checkEventsValid(false)).toBe(false);
    expect(document.getElementById('event_message1')).toHaveTextContent('Amount must be greater than 0');
  });

  it.each(['', 'invalid'])('rejects a missing or invalid Target Total amount (%s)', (amount) => {
    saveEvents([createEvent(1, 'target_total', { event_amount: amount })]);
    document.body.innerHTML = '<main><div id="event_message1" class="hide"></div></main>';
    const planner = new PlannerAdvanced({});

    expect(planner.checkEventsValid(false)).toBe(false);
    expect(document.getElementById('event_message1')).toHaveTextContent('Amount must be greater than 0');
  });

  it('keeps an earlier property validation failure after a later valid event', () => {
    saveEvents([
      createEvent(1, 'remortgage', { event_property: '1' }),
      createEvent(2, 'buy_property', { event_property: '1' }),
    ]);
    document.body.innerHTML = '<main><div id="event_message1" class="hide"></div></main>';
    const planner = new PlannerAdvanced({});
    planner.property_names = [{ id: 1, enabled: false }];

    expect(planner.checkEventsValid(false)).toBe(false);
    expect(document.getElementById('event_message1')).toHaveTextContent('Property not owned');
  });

  it('adds an event without mutating the existing event list', () => {
    const planner = new PlannerAdvanced({});
    const previousEvents = planner.state.events;
    planner.setState = (nextState) => {
      planner.state = { ...planner.state, ...nextState };
    };

    planner.addEvent();

    expect(previousEvents).toEqual([]);
    expect(planner.state.events).toEqual([1]);
  });

  it('renders a new event when Add is clicked', () => {
    localStorage.setItem('advanced', JSON.stringify({ events: [] }));
    localStorage.setItem(
      'user',
      JSON.stringify({
        scenario_name: 'Plan',
        startdate: '2025-01-01',
        max_months: 12,
        accounts: [],
        properties: [],
      }),
    );

    render(
      <main>
        <PlannerAdvanced togglePaneEdit={() => {}} />
        <div id="statusbar" />
      </main>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Add' }));

    expect(screen.getByLabelText('Event 1 name')).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('event1'))).toEqual(expect.objectContaining({ event_num: 1 }));
  });

  it('quick adds an event with its group and type selected', () => {
    localStorage.setItem('advanced', JSON.stringify({ events: [] }));
    localStorage.setItem(
      'user',
      JSON.stringify({
        scenario_name: 'Plan',
        startdate: '2025-01-01',
        max_months: 12,
        accounts: [],
        properties: [],
      }),
    );

    render(
      <main>
        <PlannerAdvanced togglePaneEdit={() => {}} />
        <div id="statusbar" />
      </main>,
    );

    expect(screen.getByRole('group', { name: 'Account' }).querySelectorAll('option')).toHaveLength(5);
    expect(screen.getByRole('group', { name: 'Property' }).querySelectorAll('option')).toHaveLength(9);
    expect(screen.getByRole('group', { name: 'Target' }).querySelectorAll('option')).toHaveLength(3);

    fireEvent.change(screen.getByRole('combobox', { name: 'Quick Add Event' }), { target: { value: 'cash_receipt' } });

    expect(screen.getByLabelText('Event 1 name')).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('event1'))).toEqual(
      expect.objectContaining({
        event_num: 1,
        event_group: 'account',
        event_type: 'cash_receipt',
      }),
    );
  });

  it('renders safely when saved event data is malformed', () => {
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
    localStorage.setItem('advanced', JSON.stringify({ events: [1] }));
    localStorage.setItem('event1', '{');
    localStorage.setItem(
      'user',
      JSON.stringify({
        scenario_name: 'Plan',
        startdate: '2025-01-01',
        accounts: [],
        properties: [],
      }),
    );

    render(
      <main>
        <PlannerAdvanced togglePaneEdit={() => {}} />
        <div id="statusbar" />
      </main>,
    );

    expect(screen.getByText('There are no saved events')).toBeInTheDocument();
    expect(warning).toHaveBeenCalled();
    warning.mockRestore();
  });

  it.each([
    ['invalid JSON', '{'],
    ['a non-object value', '[]'],
  ])('falls back safely when saved user data is %s', (_description, savedUserData) => {
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
    localStorage.setItem('advanced', JSON.stringify({ events: [] }));
    localStorage.setItem('user', savedUserData);

    render(
      <main>
        <PlannerAdvanced togglePaneEdit={() => {}} />
        <div id="statusbar" />
      </main>,
    );

    expect(screen.getByText('There are no saved events')).toBeInTheDocument();
    expect(warning).toHaveBeenCalled();
    warning.mockRestore();
  });
});
