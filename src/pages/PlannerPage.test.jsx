import { beforeEach, describe, expect, it } from 'vitest';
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
  });

  it('renders the advanced events pane', async () => {
    const user = userEvent.setup();
    renderPlannerPage();

    await user.click(screen.getByRole('button', { name: 'Events' }));

    expect(screen.getByRole('heading', { name: 'Plan Events' })).toBeInTheDocument();
  });

});
