import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import PlannerPage from './PlannerPage.jsx';
import ResultsPage from './ResultsPage.jsx';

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

    expect(screen.getByRole('status')).toHaveTextContent('Saved');
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite');
    expect(screen.getByRole('textbox', { name: 'Plan name' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Account 1 name' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add account' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete account 1' })).toBeInTheDocument();
  });

  it('announces last-account validation failures inline instead of a browser alert', async () => {
    const user = userEvent.setup();
    const alert = vi.spyOn(window, 'alert').mockImplementation(() => {});
    localStorage.setItem('user', JSON.stringify({ accounts: [1], loans: [], properties: [], events: [] }));
    localStorage.setItem(
      'account1',
      JSON.stringify({
        account_name: 'Current',
        balance: '100',
        save_rate: '0',
        interest_rate: '0',
      }),
    );

    renderPlannerPage();
    await user.click(screen.getByRole('button', { name: 'Delete account 1' }));

    const errorMessage = await screen.findByText('At least one account is needed to continue');
    expect(errorMessage.closest('[role="alert"]')).toHaveAttribute('aria-live', 'assertive');
    expect(screen.getByRole('textbox', { name: 'Account 1 name' })).toBeInTheDocument();
    expect(alert).not.toHaveBeenCalled();
    alert.mockRestore();
  });

  it('loads a starter plan with current and savings accounts, a loan, and a property', () => {
    renderPlannerPage();

    expect(screen.getByRole('textbox', { name: 'Plan name' })).toHaveValue('Default Plan');
    expect(screen.getByRole('textbox', { name: 'Account 1 name' })).toHaveValue('Current Account');
    expect(screen.getByRole('textbox', { name: 'Account 2 name' })).toHaveValue('Savings Account');
    expect(screen.getByRole('textbox', { name: 'Loan 1 name' })).toHaveValue('Loan');
    expect(screen.getByRole('textbox', { name: 'Property 1 name' })).toHaveValue('Property');
    expect(JSON.parse(localStorage.getItem('user'))).toMatchObject({
      accounts: [1, 2],
      loans: [1],
      properties: [1],
      scenario_name: 'Default Plan',
    });
  });

  it('does not replace an existing saved plan with the starter plan', () => {
    localStorage.setItem(
      'user',
      JSON.stringify({
        scenario_name: 'Existing Plan',
        accounts: [1],
        loans: [],
        properties: [],
        events: [],
      }),
    );
    localStorage.setItem(
      'account1',
      JSON.stringify({
        account_name: 'Existing Account',
        balance: '250',
        save_rate: '0',
        interest_rate: '0',
      }),
    );

    renderPlannerPage();

    expect(screen.getByRole('textbox', { name: 'Plan name' })).toHaveValue('Existing Plan');
    expect(screen.getByRole('textbox', { name: 'Account 1 name' })).toHaveValue('Existing Account');
    expect(screen.queryByRole('textbox', { name: 'Account 2 name' })).not.toBeInTheDocument();
    expect(localStorage.getItem('loan1')).toBeNull();
    expect(localStorage.getItem('property1')).toBeNull();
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

  it('does not export a stale JSON calculation after a plan edit', async () => {
    const user = userEvent.setup();
    localStorage.setItem(
      'user',
      JSON.stringify({
        scenario_name: 'Existing Plan',
        accounts: [1],
        loans: [],
        properties: [],
        events: [],
      }),
    );
    localStorage.setItem(
      'account1',
      JSON.stringify({
        account_name: 'Current',
        balance: '100',
        save_rate: '0',
        interest_rate: '0',
      }),
    );
    localStorage.setItem('results_html', '<p>Previous calculation</p>');
    localStorage.setItem('data_end', JSON.stringify({ failedMsg: '' }));
    localStorage.setItem(
      'results_json',
      JSON.stringify({
        format: 'finance-planner-results',
        version: 1,
        status: { state: 'success' },
      }),
    );
    const downloadClick = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});

    render(
      <main>
        <PlannerPage />
        <ResultsPage />
      </main>,
    );
    await user.type(screen.getByRole('textbox', { name: 'Plan name' }), ' Updated');
    await user.click(screen.getByRole('button', { name: 'JSON' }));

    expect(localStorage.getItem('results_json')).toBeNull();
    expect(downloadClick).not.toHaveBeenCalled();
    expect(warning).toHaveBeenCalledWith(
      'Structured calculation results are unavailable; recalculate the plan before exporting JSON.',
    );
    downloadClick.mockRestore();
    warning.mockRestore();
  });

  it('keeps IDs unique after adding multiple planner entities', async () => {
    const user = userEvent.setup();
    const { container } = renderPlannerPage();

    await user.click(screen.getByRole('button', { name: 'Add account' }));
    await screen.findByRole('textbox', { name: 'Account 3 balance' });
    await user.click(screen.getByRole('button', { name: 'Add loan' }));
    await screen.findByRole('textbox', { name: 'Loan 2 monthly payment' });
    await user.click(screen.getByRole('button', { name: 'Add property' }));
    await screen.findByRole('textbox', { name: 'Property 2 monthly payment' });

    const ids = [...container.querySelectorAll('[id]')].map((element) => element.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
