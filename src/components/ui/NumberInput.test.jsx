import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import NumberInput from './NumberInput.jsx';

function ControlledNumberInput(props) {
  const [value, setValue] = useState(props.val ?? '');

  function handleChange(id, nextValue) {
    setValue(nextValue);
    props.inputChangeHandler?.(id, nextValue);
  }

  return <NumberInput {...props} val={value} inputChangeHandler={handleChange} />;
}

function renderNumberInput(props = {}) {
  return render(
    <main>
      <ControlledNumberInput data-id="balance" title="Balance" {...props} />
    </main>,
  );
}

describe('NumberInput', () => {
  it('formats currency while typing and pads a single decimal place on blur', () => {
    const inputChangeHandler = vi.fn();
    renderNumberInput({ inputChangeHandler });
    const input = screen.getByRole('textbox', { name: /balance/i });

    fireEvent.change(input, { target: { value: '1234567.5' } });

    expect(input).toHaveValue('1,234,567.5');
    expect(inputChangeHandler).toHaveBeenLastCalledWith('balance', '1,234,567.5');

    fireEvent.blur(input);

    expect(input).toHaveValue('1,234,567.50');
    expect(inputChangeHandler).toHaveBeenLastCalledWith('balance', '1,234,567.50');
  });

  it('keeps the caret at the start when formatting input before the first digit', () => {
    renderNumberInput();
    const input = screen.getByRole('textbox', { name: /balance/i });
    const setSelectionRange = vi.spyOn(input, 'setSelectionRange');
    Object.defineProperty(input, 'selectionStart', {
      configurable: true,
      get: () => 0,
    });

    fireEvent.change(input, { target: { value: '1234' } });

    expect(input).toHaveValue('1,234');
    expect(setSelectionRange).toHaveBeenCalledWith(0, 0);
  });

  it('accepts a null value and does not require a change handler', () => {
    expect(() =>
      render(
        <main>
          <NumberInput data-id="balance" title="Balance" val={null} />
        </main>,
      ),
    ).not.toThrow();
    expect(screen.getByRole('textbox', { name: /balance/i })).toHaveValue('');
    expect(() =>
      fireEvent.change(screen.getByRole('textbox', { name: /balance/i }), {
        target: { value: '12' },
      }),
    ).not.toThrow();
  });

  it('uses a contextual accessible name without changing the visible label', () => {
    renderNumberInput({ ariaLabel: 'Account 2 balance' });

    const input = screen.getByRole('textbox', { name: 'Account 2 balance' });
    expect(input.closest('label')).toHaveTextContent('Balance');
  });

  it('shows inline help and a focusable tooltip that Escape can dismiss', async () => {
    const user = userEvent.setup();
    const { container } = renderNumberInput({
      id: 'account-1-balance',
      ariaLabel: 'Account 1 balance',
      helpText: 'Starting balance on the plan start date.',
      tooltipText: 'This is before projected savings, interest, and scheduled events.',
    });
    const input = screen.getByRole('textbox', { name: 'Account 1 balance' });
    const tooltip = container.querySelector('[role="tooltip"]');

    expect(input).toHaveAttribute('aria-describedby', 'account-1-balance-help account-1-balance-tooltip');
    expect(screen.getByText('Starting balance on the plan start date.')).toBeVisible();
    expect(tooltip).not.toBeVisible();

    await user.tab();
    expect(input).toHaveFocus();
    expect(tooltip).toBeVisible();

    await user.keyboard('{Escape}');
    expect(tooltip).not.toBeVisible();

    input.blur();
    await user.hover(input);
    expect(tooltip).toBeVisible();
    await user.unhover(input);
    expect(tooltip).not.toBeVisible();
  });
});
