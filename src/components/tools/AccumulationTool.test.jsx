import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AccumulationTool from './AccumulationTool.jsx';

beforeEach(() => localStorage.clear());

describe('AccumulationTool', () => {
  it('renders safely with missing shared data, callbacks, and malformed saved terms', () => {
    localStorage.setItem(
      'tool_Accumulation',
      JSON.stringify({
        num_years: { value: '10' },
        num_payments: ['120'],
      }),
    );

    render(
      <main>
        <AccumulationTool sharedData={null} handleChange={null} />
      </main>,
    );

    expect(screen.getByLabelText(/Initial Amount/)).toHaveValue('');
    expect(screen.getByLabelText(/^Rate/)).toHaveValue(null);
    expect(screen.getByLabelText(/^Years/)).toHaveValue(null);
    expect(screen.getByLabelText(/Or Months/)).toHaveValue(null);
    expect(document.getElementById('increase')).toHaveValue('');
    expect(document.getElementById('accumulated_amount')).toHaveValue('');
  });

  it('calculates valid accumulation and enforces the supported duration range', () => {
    localStorage.setItem(
      'tool_Accumulation',
      JSON.stringify({
        num_years: '',
        num_payments: '24',
      }),
    );
    render(
      <main>
        <AccumulationTool sharedData={{ amount: '1,000', rate: '12' }} handleChange={() => {}} />
      </main>,
    );

    expect(document.getElementById('increase')).toHaveValue('254');
    expect(document.getElementById('accumulated_amount')).toHaveValue('1,254');

    fireEvent.change(screen.getByLabelText(/^Years/), {
      target: { value: '2' },
    });
    expect(screen.getByLabelText(/Or Months/)).toHaveValue(24);
    expect(document.getElementById('accumulated_amount')).toHaveValue('1,254');

    fireEvent.change(screen.getByLabelText(/Or Months/), {
      target: { value: '1000' },
    });
    expect(screen.getByLabelText(/Or Months/)).toHaveValue(24);
    expect(document.getElementById('accumulated_amount')).toHaveValue('1,254');
  });

  it('ignores invalid shared field updates and rejects out-of-range calculation inputs', () => {
    const handleChange = vi.fn();
    render(
      <main>
        <AccumulationTool sharedData={{ amount: '-1', rate: '101' }} handleChange={handleChange} />
      </main>,
    );

    expect(document.getElementById('increase')).toHaveValue('');
    expect(document.getElementById('accumulated_amount')).toHaveValue('');

    fireEvent.change(screen.getByLabelText(/^Rate/), {
      target: { value: '5' },
    });
    expect(handleChange).toHaveBeenCalledWith({ amount: '-1', rate: '5' });
  });
});
