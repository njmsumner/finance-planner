import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PlannerPage from './PlannerPage.jsx';

beforeEach(() => localStorage.clear());

function renderPlannerPage() {
  return render(
    <main>
      <PlannerPage />
    </main>,
  );
}

describe('PlannerPage', () => {
  it('renders the planner edit form', () => {
    renderPlannerPage();

    expect(screen.getByRole('heading', { name: 'Accounts' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Plan name' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Account 1 name' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add account' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete account 1' })).toBeInTheDocument();
  });

  it.each(['{invalid', JSON.stringify({ modified: 'yes' }), 'null'])(
    'renders the planner when saved state is invalid (%s)',
    (savedState) => {
      localStorage.setItem('current_plan', savedState);
      const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});

      renderPlannerPage();

      expect(screen.getByRole('textbox', { name: 'Plan name' })).toBeInTheDocument();
      expect(warning).toHaveBeenCalled();
      warning.mockRestore();
    },
  );

  it('renders the advanced events pane', async () => {
    const user = userEvent.setup();
    renderPlannerPage();

    await user.click(screen.getByRole('button', { name: 'Events' }));

    expect(screen.getByRole('heading', { name: 'Plan Events' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close event types help' })).toBeInTheDocument();
  });

  it('adds another account from the planner form', async () => {
    const user = userEvent.setup();
    renderPlannerPage();

    await user.click(screen.getByRole('button', { name: 'Add account' }));

    expect(await screen.findByRole('textbox', { name: 'Account 2 name' })).toBeInTheDocument();
  });
});
