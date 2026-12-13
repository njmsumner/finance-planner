import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ImportPage from './ImportPage.jsx';

const firstPlan = { user: { safe_name: 'FirstPlan', scenario_name: 'First Plan' }, account1: { balance: 1000 } };
const secondPlan = { user: { safe_name: 'SecondPlan', scenario_name: 'Second Plan' }, account1: { balance: 2000 } };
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
  it('renders the import page heading, textarea, and import button', () => {
    const { unmount } = renderImportPage();

    expect(screen.getByRole('heading', { name: 'Import Page' })).toBeInTheDocument();
    expect(screen.getByLabelText('Saved plan JSON')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Import' })).toBeInTheDocument();

    unmount();
  });

  it('shows a JSON error message when the import fails with empty input', async () => {
    const { unmount } = renderImportPage();

    const textarea = screen.getByLabelText('Saved plan JSON');
    fireEvent.change(textarea, { target: { value: '' } });

    const button = screen.getByRole('button', { name: 'Import' });
    await userEvent.click(button);

    expect(screen.getByText('The pasted content is not valid JSON.')).toBeInTheDocument();

    unmount();
  });

  it('shows an error for non-JSON input', async () => {
    const { unmount } = renderImportPage();

    const textarea = screen.getByLabelText('Saved plan JSON');
    fireEvent.change(textarea, { target: { value: '{broken' } });

    const button = screen.getByRole('button', { name: 'Import' });
    await userEvent.click(button);

    expect(screen.getByText('The pasted content is not valid JSON.')).toBeInTheDocument();

    unmount();
  });

  it('shows a fallback error when importing throws a non-Error value', async () => {
    const { unmount } = renderImportPage();
    const storageDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: { setItem: () => { throw null; } },
    });

    try {
      fireEvent.change(screen.getByLabelText('Saved plan JSON'), {
        target: { value: JSON.stringify(firstPlan) },
      });
      await userEvent.click(screen.getByRole('button', { name: 'Import' }));

      expect(screen.getByRole('alert')).toHaveTextContent('Unable to import saved plans.');
    } finally {
      Object.defineProperty(globalThis, 'localStorage', storageDescriptor);
      unmount();
    }
  });

  it('imports a single saved plan and shows success', async () => {
    const { unmount } = renderImportPage();

    const textarea = screen.getByLabelText('Saved plan JSON');
    fireEvent.change(textarea, { target: { value: JSON.stringify(firstPlan) } });

    const button = screen.getByRole('button', { name: 'Import' });
    await userEvent.click(button);

    expect(localStorage.getItem('cfg_FirstPlan')).toEqual(JSON.stringify(firstPlan));

    const messageElement = screen.getByText(/Imported 1 plan/);
    expect(messageElement).toBeInTheDocument();

    unmount();
  });

  it('imports multiple saved plans', async () => {
    const { unmount } = renderImportPage();

    const textarea = screen.getByLabelText('Saved plan JSON');
    fireEvent.change(textarea, { target: { value: JSON.stringify([firstPlan, secondPlan]) } });

    const button = screen.getByRole('button', { name: 'Import' });
    await userEvent.click(button);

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

    const button = screen.getByRole('button', { name: 'Import' });
    await userEvent.click(button);

    expect(screen.getByText('The import does not contain any saved plans.')).toBeInTheDocument();

    unmount();
  });

  it('shows validation error when a plan lacks user.safe_name', async () => {
    const { unmount } = renderImportPage();

    const textarea = screen.getByLabelText('Saved plan JSON');
    fireEvent.change(textarea, { target: { value: JSON.stringify([planWithoutSafeName]) } });

    const button = screen.getByRole('button', { name: 'Import' });
    await userEvent.click(button);

    expect(screen.getByText(/must include user.*safe_name/i)).toBeInTheDocument();

    unmount();
  });
});