import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import Property from './Property.jsx';

beforeEach(() => {
  localStorage.clear();
  document.body.innerHTML = '';
  vi.clearAllMocks();
});

function renderProperty(num = 1) {
  localStorage.setItem(`property${num}`, JSON.stringify({
    property_name: 'House',
    property_value: '500000',
    loan_amount: '400000',
    monthly_payment: '2500',
    interest_rate: '3.5',
    appreciation_rate: '2.0',
    monthly_overpayment: 0,
    cost: 0,
    enabled: true
  }));
  
  return render(
    <main>
      <Property num={num} removeProperty={vi.fn()} />
    </main>
  );
}

describe('Property', () => {
  it('renders property panel with correct structure', () => {
    renderProperty(1);
    
    const panel = document.querySelector('div.panelitem');
    expect(panel).toBeInTheDocument();
    expect(panel).toHaveAttribute('data-id', 'property1');
    expect(panel).toHaveAttribute('data-help', 'property');
  });

  it('renders property name input', () => {
    renderProperty(1);
    
    const nameInput = document.querySelector('input[data-id="property_name"]');
    expect(nameInput).toBeInTheDocument();
    expect(nameInput).toHaveAttribute('data-id', 'property_name');
  });

  it('renders property value input', () => {
    renderProperty(1);
    
    const valueInput = document.querySelector('input[data-id="property_value"]');
    expect(valueInput).toBeInTheDocument();
    expect(valueInput).toHaveAttribute('data-id', 'property_value');
  });

  it('renders loan amount input', () => {
    renderProperty(1);
    
    const loanInput = document.querySelector('input[data-id="loan_amount"]');
    expect(loanInput).toBeInTheDocument();
    expect(loanInput).toHaveAttribute('data-id', 'loan_amount');
  });

  it('renders monthly payment input', () => {
    renderProperty(1);
    
    const monthlyInput = document.querySelector('input[data-id="monthly_payment"]');
    expect(monthlyInput).toBeInTheDocument();
    expect(monthlyInput).toHaveAttribute('data-id', 'monthly_payment');
  });

  it('renders enabled checkbox', () => {
    renderProperty(1);
    
    const enabledCheckbox = document.querySelector('input[data-id="enabled"]');
    expect(enabledCheckbox).toBeInTheDocument();
    expect(enabledCheckbox).toHaveAttribute('data-id', 'enabled');
    expect(enabledCheckbox).toHaveAttribute('type', 'checkbox');
  });

  it('calls removeProperty handler when delete button is clicked', () => {
    const removeProperty = vi.fn();
    render(
      <main>
        <Property num={1} removeProperty={removeProperty} />
      </main>
    );
    
    const deleteButton = screen.getByRole('button', { name: /delete property/i });
    fireEvent.click(deleteButton);
    
    expect(removeProperty).toHaveBeenCalledOnce();
  });
});