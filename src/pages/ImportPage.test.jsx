import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import ImportPage from './ImportPage.jsx';

const firstPlan = {
  user: { safe_name: 'FirstPlan', scenario_name: 'First Plan' },
  account1: { balance: 1000 },
};
const secondPlan = {
  user: { safe_name: 'SecondPlan', scenario_name: 'Second Plan' },
  account1: { balance: 2000 },
};
const planWithoutSafeName = { user: {} };

beforeEach(() => localStorage.clear());

function renderImportPage() {
  return render(
    <main>
      <ImportPage />
    </main>,
  );
}

describe('ImportPage', () => {
  it('renders the import page heading, textarea, and import button', async () => {
    const { unmount } = renderImportPage();

    expect(screen.getByRole('heading', { name: 'Import Page' })).toBeInTheDocument();
    expect(screen.getByLabelText('Saved plan JSON')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Preview import' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Import plans' })).toBeDisabled();
    await userEvent.click(screen.getByText('JSON shape and example'));
    expect(screen.getByText(/Each plan must be a JSON object with a non-empty/)).toBeInTheDocument();

    unmount();
  });

  it('previews invalid records without changing storage and blocks import', async () => {
    const { unmount } = renderImportPage();
    fireEvent.change(screen.getByLabelText('Saved plan JSON'), {
      target: {
        value: JSON.stringify([firstPlan, planWithoutSafeName, secondPlan]),
      },
    });

    await userEvent.click(screen.getByRole('button', { name: 'Preview import' }));

    expect(screen.getByText(/Preview: 3 records; 1 invalid record\./)).toBeInTheDocument();
    expect(screen.getByText(/Plan 2 must be a JSON object with a non-empty user.safe_name/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Import plans' })).toBeDisabled();
    expect(localStorage.length).toBe(0);

    unmount();
  });

  it('requires a successful preview before importing valid plans', async () => {
    const { unmount } = renderImportPage();
    fireEvent.change(screen.getByLabelText('Saved plan JSON'), {
      target: { value: JSON.stringify([firstPlan, secondPlan]) },
    });

    await userEvent.click(screen.getByRole('button', { name: 'Preview import' }));
    expect(
      screen.getByText(/Preview: 2 records; 0 invalid records\. No saved plans have changed\./),
    ).toBeInTheDocument();
    expect(localStorage.length).toBe(0);
    expect(screen.getByRole('button', { name: 'Import plans' })).toBeEnabled();

    await userEvent.click(screen.getByRole('button', { name: 'Import plans' }));
    expect(localStorage.getItem('cfg_FirstPlan')).toEqual(JSON.stringify(firstPlan));
    expect(localStorage.getItem('cfg_SecondPlan')).toEqual(JSON.stringify(secondPlan));
    expect(screen.getByRole('status')).toHaveTextContent('Imported 2 plans.');

    unmount();
  });

  it('shows a JSON error message when the import fails with empty input', async () => {
    const { unmount } = renderImportPage();

    const textarea = screen.getByLabelText('Saved plan JSON');
    fireEvent.change(textarea, { target: { value: '' } });

    const button = screen.getByRole('button', { name: 'Preview import' });
    await userEvent.click(button);

    expect(screen.getByRole('alert')).toHaveTextContent('The pasted content is not valid JSON.');
    expect(screen.getByRole('alert')).toHaveAttribute('aria-live', 'assertive');

    unmount();
  });

  it('shows an error for non-JSON input', async () => {
    const { unmount } = renderImportPage();

    const textarea = screen.getByLabelText('Saved plan JSON');
    fireEvent.change(textarea, { target: { value: '{broken' } });

    const button = screen.getByRole('button', { name: 'Preview import' });
    await userEvent.click(button);

    expect(screen.getByRole('alert')).toHaveTextContent('The pasted content is not valid JSON.');
    expect(screen.getByRole('alert')).toHaveAttribute('aria-live', 'assertive');

    unmount();
  });

  it('shows a fallback error when importing throws a non-Error value', async () => {
    const { unmount } = renderImportPage();
    const storageDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: () => null,
        removeItem: () => {},
        setItem: () => {
          throw null;
        },
      },
    });

    try {
      fireEvent.change(screen.getByLabelText('Saved plan JSON'), {
        target: { value: JSON.stringify(firstPlan) },
      });
      await userEvent.click(screen.getByRole('button', { name: 'Preview import' }));
      await userEvent.click(screen.getByRole('button', { name: 'Import plans' }));

      expect(screen.getByRole('alert')).toHaveTextContent('Unable to import saved plans.');
      expect(screen.getByRole('alert')).toHaveAttribute('aria-live', 'assertive');
    } finally {
      Object.defineProperty(globalThis, 'localStorage', storageDescriptor);
      unmount();
    }
  });

  it('imports a single saved plan and shows success', async () => {
    const { unmount } = renderImportPage();

    const textarea = screen.getByLabelText('Saved plan JSON');
    fireEvent.change(textarea, {
      target: { value: JSON.stringify(firstPlan) },
    });

    await userEvent.click(screen.getByRole('button', { name: 'Preview import' }));
    await userEvent.click(screen.getByRole('button', { name: 'Import plans' }));

    expect(localStorage.getItem('cfg_FirstPlan')).toEqual(JSON.stringify(firstPlan));

    const messageElement = screen.getByRole('status');
    expect(messageElement).toHaveTextContent(/Imported 1 plan/);
    expect(messageElement).toHaveAttribute('aria-live', 'polite');

    unmount();
  });

  it('imports multiple saved plans', async () => {
    const { unmount } = renderImportPage();

    const textarea = screen.getByLabelText('Saved plan JSON');
    fireEvent.change(textarea, {
      target: { value: JSON.stringify([firstPlan, secondPlan]) },
    });

    await userEvent.click(screen.getByRole('button', { name: 'Preview import' }));
    await userEvent.click(screen.getByRole('button', { name: 'Import plans' }));

    expect(localStorage.getItem('cfg_FirstPlan')).toEqual(JSON.stringify(firstPlan));
    expect(localStorage.getItem('cfg_SecondPlan')).toEqual(JSON.stringify(secondPlan));

    const messageElement = screen.getByText(/Imported 2 plans/);
    expect(messageElement).toBeInTheDocument();

    unmount();
  });

  it('shows the collection error when the import contains no plans', async () => {
    const { unmount } = renderImportPage();

    const textarea = screen.getByLabelText('Saved plan JSON');
    fireEvent.change(textarea, { target: { value: '[]' } });

    const button = screen.getByRole('button', { name: 'Preview import' });
    await userEvent.click(button);

    expect(screen.getByRole('alert')).toHaveTextContent('The import does not contain any saved plans.');

    unmount();
  });

  it('shows validation error when a plan lacks user.safe_name', async () => {
    const { unmount } = renderImportPage();

    const textarea = screen.getByLabelText('Saved plan JSON');
    fireEvent.change(textarea, {
      target: { value: JSON.stringify([planWithoutSafeName]) },
    });

    const button = screen.getByRole('button', { name: 'Preview import' });
    await userEvent.click(button);

    expect(screen.getByText(/must be a JSON object with a non-empty user\.safe_name/i)).toBeInTheDocument();

    unmount();
  });
});
