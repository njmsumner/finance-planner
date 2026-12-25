import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Account from './Account.jsx';
import Event from './Event.jsx';
import Loan from './Loan.jsx';
import Property from './Property.jsx';

const accountNames = [
  { id: 1, name: 'Current' },
  { id: 2, name: 'Savings' },
];
const propertyNames = [
  { id: 1, name: 'Home' },
  { id: 2, name: 'Rental' },
];

beforeEach(() => localStorage.clear());

describe('planner entity selectors', () => {
  it('keeps repeated planner controls accessible and entity IDs unique', () => {
    const removeAccount = vi.fn();
    const removeLoan = vi.fn();
    const removeProperty = vi.fn();
    const removeEvent = vi.fn();
    const { container } = render(
      <main>
        <Account num={1} removeAccount={removeAccount} />
        <Account num={2} removeAccount={removeAccount} />
        <Loan num={1} account_names={accountNames} removeLoan={removeLoan} />
        <Loan num={2} account_names={accountNames} removeLoan={removeLoan} />
        <Property num={1} removeProperty={removeProperty} />
        <Property num={2} removeProperty={removeProperty} />
        <Event
          num={1}
          account_names={accountNames}
          property_names={propertyNames}
          min_date='2000-01-01'
          removeEvent={removeEvent}
        />
        <Event
          num={2}
          account_names={accountNames}
          property_names={propertyNames}
          min_date='2000-01-01'
          removeEvent={removeEvent}
        />
      </main>,
    );

    const ids = [...container.querySelectorAll('[id]')].map((element) => element.id);
    expect(new Set(ids).size).toBe(ids.length);

    expect(screen.getByRole('textbox', { name: 'Account 2 balance' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Account 2 save rate' })).toBeInTheDocument();
    expect(screen.getByRole('spinbutton', { name: 'Account 2 interest rate' })).toBeInTheDocument();

    expect(screen.getByRole('combobox', { name: 'Loan 2 account from' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Loan 2 monthly payment' })).toBeInTheDocument();
    expect(screen.getByRole('spinbutton', { name: 'Loan 2 number of months' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Loan 2 total loan amount' })).toBeInTheDocument();

    expect(screen.getByRole('textbox', { name: 'Property 2 property value' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Property 2 loan amount' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Property 2 monthly payment' })).toBeInTheDocument();
    expect(screen.getByRole('spinbutton', { name: 'Property 2 interest rate' })).toBeInTheDocument();
    expect(screen.getByRole('spinbutton', { name: 'Property 2 appreciation rate' })).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Property 2 already purchased' })).toBeInTheDocument();

    expect(screen.getByRole('textbox', { name: 'Event 2 name' })).toBeInTheDocument();
    expect(screen.getByLabelText('Event 2 event date')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Event 2 select group' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Event 2 event type' })).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Event 2 enabled' })).toBeInTheDocument();
    expect(container.querySelector('[data-id="event2"] [data-id="event_date"]')).toBe(
      screen.getByLabelText('Event 2 event date'),
    );

    for (const [entity, remove] of [
      ['account', removeAccount],
      ['loan', removeLoan],
      ['property', removeProperty],
      ['event', removeEvent],
    ]) {
      const deleteButton = screen.getByRole('button', {
        name: `Delete ${entity} 2`,
      });
      fireEvent.click(deleteButton);
      expect(remove).toHaveBeenCalledOnce();
      expect(remove.mock.calls[0][0].target).toHaveAttribute('data-id', '2');
    }
  });
});
