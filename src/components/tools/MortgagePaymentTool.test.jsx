import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import MortgagePaymentTool from './MortgagePaymentTool.jsx';

beforeEach(() => localStorage.clear());

describe('MortgagePaymentTool', () => {
  it('renders safely with missing or invalid shared data and callbacks', () => {
    render(
      <main>
        <MortgagePaymentTool sharedData={null} handleChange={null} />
      </main>,
    );

    expect(screen.getByLabelText(/Initial Loan Amount/)).toHaveValue('');
    expect(screen.getByLabelText(/Interest Rate/)).toHaveValue(null);
    expect(screen.getByLabelText(/Mortgage Term Years/)).toHaveValue(25);
    expect(screen.getByLabelText(/Or Mortgage Term Months/)).toHaveValue(300);

    fireEvent.change(screen.getByLabelText(/Or Mortgage Term Months/), {
      target: { value: '12' },
    });
    expect(screen.getByLabelText(/Or Mortgage Term Months/)).toHaveValue(12);
  });

  it('normalizes malformed saved term values before rendering controlled inputs', () => {
    localStorage.setItem(
      'tool_MortgagePayment',
      JSON.stringify({
        num_years: { value: '10' },
        num_payments: ['120'],
      }),
    );

    render(
      <main>
        <MortgagePaymentTool sharedData={{ loan_amount: {}, interest_rate: null }} handleChange={() => {}} />
      </main>,
    );

    expect(screen.getByLabelText(/Mortgage Term Years/)).toHaveValue(null);
    expect(screen.getByLabelText(/Or Mortgage Term Months/)).toHaveValue(null);
    expect(screen.getByLabelText(/Initial Loan Amount/)).toHaveValue('');
  });

  it('does not calculate a mortgage for values outside the input constraints', () => {
    render(
      <main>
        <MortgagePaymentTool sharedData={{ loan_amount: '-1000', interest_rate: '101' }} handleChange={() => {}} />
      </main>,
    );

    fireEvent.change(screen.getByLabelText(/Or Mortgage Term Months/), {
      target: { value: '12' },
    });

    expect(document.getElementById('monthly_payment')).toHaveValue('');
    expect(document.getElementById('total_interest')).toHaveValue('');
  });
});
