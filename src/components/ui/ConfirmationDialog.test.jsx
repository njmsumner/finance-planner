import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import ConfirmationDialog from './ConfirmationDialog.jsx';
import { requestConfirmation } from '../../utils/confirmation.js';

function renderConfirmation() {
  return render(
    <main>
      <button type="button">Start deletion</button>
      <ConfirmationDialog />
    </main>,
  );
}

describe('ConfirmationDialog', () => {
  it('opens with a named dialog, defaults focus to Cancel, and cancels on Escape', async () => {
    const user = userEvent.setup();
    renderConfirmation();
    const opener = screen.getByRole('button', { name: 'Start deletion' });
    opener.focus();

    const confirmation = requestConfirmation({
      title: 'Delete saved plan?',
      message: 'Permanently delete this plan?',
      confirmLabel: 'Delete plan',
    });

    const dialog = await screen.findByRole('dialog', { name: 'Delete saved plan?' });
    expect(dialog).toHaveAttribute('aria-describedby', 'confirmation-message');
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
    expect(await screen.findByText('Permanently delete this plan?')).toBeInTheDocument();

    await user.keyboard('{Escape}');

    await expect(confirmation).resolves.toBe(false);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it('returns true only when the action-specific destructive button is activated', async () => {
    const user = userEvent.setup();
    renderConfirmation();

    const confirmation = requestConfirmation({
      title: 'Delete all saved plans?',
      message: 'This will permanently delete every saved plan.',
      confirmLabel: 'Delete all plans',
    });

    const action = await screen.findByRole('button', { name: 'Delete all plans' });
    await user.click(action);

    await expect(confirmation).resolves.toBe(true);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
