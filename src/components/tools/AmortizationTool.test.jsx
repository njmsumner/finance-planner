import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AmortizationTool from './AmortizationTool.jsx';

beforeEach(() => localStorage.clear());

describe('AmortizationTool', () => {
  it('renders safely with missing shared data and callbacks', () => {
    render(
      <main>
        <AmortizationTool sharedData={null} handleChange={null} />
      </main>,
    );

    expect(screen.getByLabelText(/Initial Loan Amount/)).toHaveValue('');
    expect(screen.getByLabelText(/Interest Rate/)).toHaveValue(null);
    expect(screen.getByLabelText(/Monthly Payment/)).toHaveValue('');
    expect(screen.getByLabelText(/Years Remaining/)).toHaveValue(25);
    expect(screen.getByLabelText(/Or Months Remaining/)).toHaveValue(300);

    fireEvent.change(screen.getByLabelText(/Or Months Remaining/), {
      target: { value: '12' },
    });
    expect(screen.getByLabelText(/Or Months Remaining/)).toHaveValue(12);
  });

  it('normalizes malformed saved term and shared values before rendering', () => {
    localStorage.setItem(
      'tool_Amortization',
      JSON.stringify({
        num_years: { value: '10' },
        num_payments: ['120'],
        start_date: '2026-99-99',
      }),
    );

    render(
      <main>
        <AmortizationTool
          sharedData={{
            loan_amount: {},
            interest_rate: null,
            monthly_payment: ['1000'],
          }}
          handleChange={null}
        />
      </main>,
    );

    expect(screen.getByLabelText(/Years Remaining/)).toHaveValue(null);
    expect(screen.getByLabelText(/Or Months Remaining/)).toHaveValue(null);
    expect(screen.getByLabelText(/Initial Loan Amount/)).toHaveValue('');
    expect(screen.getByLabelText(/Monthly Payment/)).toHaveValue('');
    expect(document.getElementById('amount_paid')).toHaveValue('');
    expect(document.getElementById('amount_remaining')).toHaveValue('');
  });

  it('calculates only when every amount and the duration are valid', () => {
    localStorage.setItem(
      'tool_Amortization',
      JSON.stringify({
        num_years: '',
        num_payments: '12',
        start_date: '2026-01-01',
      }),
    );
    render(
      <main>
        <AmortizationTool
          sharedData={{
            loan_amount: '100,000',
            interest_rate: '6',
            monthly_payment: '1,200',
          }}
          handleChange={() => {}}
        />
      </main>,
    );

    expect(document.getElementById('amount_paid')).toHaveValue('86,057');
    expect(document.getElementById('amount_remaining')).toHaveValue('13,943');

    fireEvent.change(screen.getByLabelText(/Or Months Remaining/), {
      target: { value: '1000' },
    });
    expect(screen.getByLabelText(/Or Months Remaining/)).toHaveValue(12);
    expect(document.getElementById('amount_paid')).toHaveValue('86,057');
  });

  it('updates only supported shared fields and preserves the other data', () => {
    const handleChange = vi.fn();
    render(
      <main>
        <AmortizationTool
          sharedData={{
            loan_amount: '',
            interest_rate: '',
            monthly_payment: '',
            extra: 'preserved',
          }}
          handleChange={handleChange}
        />
      </main>,
    );

    fireEvent.change(screen.getByLabelText(/Interest Rate/), {
      target: { value: '5' },
    });

    expect(handleChange).toHaveBeenCalledWith({
      loan_amount: '',
      interest_rate: '5',
      monthly_payment: '',
      extra: 'preserved',
    });
  });
});
