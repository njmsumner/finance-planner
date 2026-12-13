import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import DataValue from './DataValue.jsx';

function renderDataValue(props = {}) {
  return render(
    <main>
      <DataValue title="Amount" id="amount" {...props} />
    </main>,
  );
}

describe('DataValue', () => {
  it('uses val as an uncontrolled fallback and value as the controlled value', () => {
    const { rerender } = renderDataValue({ val: 0 });
    const input = screen.getByRole('textbox', { name: /amount/i });

    expect(input).toHaveValue('0');
    expect(input).toHaveAttribute('id', 'amount');

    rerender(
      <main>
        <DataValue title="Amount" id="amount" val="fallback" value="current" />
      </main>,
    );

    expect(screen.getByRole('textbox', { name: /amount/i })).toHaveValue('current');
  });

  it('uses an empty value for null, non-finite, and non-primitive input values', () => {
    const { rerender } = renderDataValue({ val: null });
    let input = screen.getByRole('textbox', { name: /amount/i });
    expect(input).toHaveValue('');

    rerender(
      <main>
        <DataValue title="Amount" value={Number.POSITIVE_INFINITY} />
      </main>,
    );
    input = screen.getByRole('textbox', { name: /amount/i });
    expect(input).toHaveValue('');

    rerender(
      <main>
        <DataValue title="Amount" value={{ amount: 10 }} />
      </main>,
    );
    expect(screen.getByRole('textbox', { name: /amount/i })).toHaveValue('');
  });

  it('omits invalid attribute values without failing to render', () => {
    renderDataValue({
      id: { invalid: true },
      'data-id': { invalid: true },
    });
    const input = screen.getByRole('textbox', { name: /amount/i });

    expect(input).not.toHaveAttribute('id');
    expect(input).not.toHaveAttribute('data-id');
  });
});
