import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import Event from './Event.jsx';

beforeEach(() => {
  localStorage.clear();
  document.body.innerHTML = '';
  vi.clearAllMocks();
});

function renderEvent(num = 1) {
  const accounts = [
    { id: 1, name: 'Current', enabled: true },
    { id: 2, name: 'Savings', enabled: true }
  ];
  const property_names = [
    { id: 1, name: 'House', enabled: true }
  ];
  
  // Pre-populate localStorage so componentDidMount finds data
  localStorage.setItem(`event${num}`, JSON.stringify({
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
    enabled: true
  }));
  
  return render(
    <main>
      <Event 
        num={num} 
        account_names={accounts} 
        property_names={property_names}
      />
    </main>
  );
}

describe('Event', () => {
  it('renders event container with data-help attribute', () => {
    renderEvent(1);
    
    const mainDiv = document.querySelector('.panelitem.wide');
    expect(mainDiv).toBeInTheDocument();
    expect(mainDiv).toHaveAttribute('data-help', 'event');
  });

  it('renders event name input with value', () => {
    renderEvent(1);
    
    const nameInput = document.querySelector('input[data-id="event_name"]');
    expect(nameInput).toBeInTheDocument();
    expect(nameInput).toHaveAttribute('data-id', 'event_name');
    expect(nameInput).toHaveValue('Test Event');
  });

  it('renders event date input', () => {
    renderEvent(1);
    
    const dateInput = document.querySelector('input[data-id="event_date"]');
    expect(dateInput).toBeInTheDocument();
    expect(dateInput).toHaveAttribute('data-id', 'event_date');
  });

  it('renders event group dropdown', () => {
    renderEvent(1);
    
    const groupSelect = document.querySelector('select[data-id="event_group"]');
    expect(groupSelect).toBeInTheDocument();
    expect(groupSelect).toHaveAttribute('data-id', 'event_group');
  });

  it('renders event type dropdown', () => {
    renderEvent(1);
    
    const typeSelect = document.querySelector('select[data-id="event_type"]');
    expect(typeSelect).toBeInTheDocument();
    expect(typeSelect).toHaveAttribute('data-id', 'event_type');
  });

  it('renders enabled checkbox', () => {
    renderEvent(1);
    
    const enabledCheckbox = document.querySelector('input[data-id="enabled"]');
    expect(enabledCheckbox).toBeInTheDocument();
    expect(enabledCheckbox).toHaveAttribute('data-id', 'enabled');
    expect(enabledCheckbox).toHaveAttribute('type', 'checkbox');
  });

  it('renders property dropdown with property names', () => {
    renderEvent(1);
    
    const propertySelect = document.querySelector('select[data-id="event_property"]');
    expect(propertySelect).toBeInTheDocument();
    expect(propertySelect).toHaveAttribute('data-id', 'event_property');
    
    const options = Array.from(propertySelect.options).map(opt => opt.value);
    expect(options).toEqual(['1']);
  });

  it('renders account dropdown with account names', () => {
    renderEvent(1);
    
    const accountSelect = document.querySelector('select[data-id="event_account_from"]');
    expect(accountSelect).toBeInTheDocument();
    expect(accountSelect).toHaveAttribute('data-id', 'event_account_from');
    
    const options = Array.from(accountSelect.options).map(opt => opt.value);
    expect(options).toEqual(['1', '2']);
  });

  it('renders account to dropdown with account names', () => {
    renderEvent(1);
    
    const accountToSelect = document.querySelector('select[data-id="event_account_to"]');
    expect(accountToSelect).toBeInTheDocument();
    expect(accountToSelect).toHaveAttribute('data-id', 'event_account_to');
    
    const options = Array.from(accountToSelect.options).map(opt => opt.value);
    expect(options).toEqual(['1', '2']);
  });

  it('renders amount input', () => {
    renderEvent(1);
    
    const amountInput = document.querySelector('input[data-id="event_amount"]');
    expect(amountInput).toBeInTheDocument();
    expect(amountInput).toHaveAttribute('data-id', 'event_amount');
  });

  it('renders transfer type dropdown', () => {
    renderEvent(1);
    
    const transferSelect = document.querySelector('select[data-id="event_transfer_type"]');
    expect(transferSelect).toBeInTheDocument();
    expect(transferSelect).toHaveAttribute('data-id', 'event_transfer_type');
  });

  it('renders interest rate input', () => {
    renderEvent(1);
    
    const interestInput = document.querySelector('input[data-id="event_interest"]');
    expect(interestInput).toBeInTheDocument();
    expect(interestInput).toHaveAttribute('data-id', 'event_interest');
  });

  it('renders number of years input', () => {
    renderEvent(1);
    
    const yearsInput = document.querySelector('input[data-id="num_years"]');
    expect(yearsInput).toBeInTheDocument();
    expect(yearsInput).toHaveAttribute('data-id', 'num_years');
  });

  it('renders number of months input', () => {
    renderEvent(1);
    
    const monthsInput = document.querySelector('input[data-id="num_months"]');
    expect(monthsInput).toBeInTheDocument();
    expect(monthsInput).toHaveAttribute('data-id', 'num_months');
  });

  it('renders delete button', () => {
    renderEvent(1);
    
    const deleteButton = screen.getByRole('button', { name: /delete event/i });
    expect(deleteButton).toBeInTheDocument();
    expect(deleteButton).toHaveAttribute('data-id', '1');
  });
});