import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ToolsPanel from './ToolsPanel.jsx';

beforeEach(() => localStorage.clear());

describe('ToolsPanel mortgage calculator', () => {
  it('shows the correct payment for a zero-interest loan', async () => {
    const user = userEvent.setup();
    render(
      <main>
        <ToolsPanel />
      </main>,
    );

    const form = screen.getByRole('heading', { name: 'Mortgage Payment Calculator' }).closest('form');
    await user.type(within(form).getByLabelText(/Initial Loan Amount/), '12000');
    await user.type(within(form).getByLabelText(/Interest Rate/), '0');
    await user.type(within(form).getByLabelText(/Or Mortgage Term Months/), '12');

    expect(form.querySelector('#monthly_payment')).toHaveValue('1,000');
    expect(form.querySelector('#total_interest')).toHaveValue('0');
  });
});
