import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import ResultsPage from './ResultsPage.jsx';

beforeEach(() => {
  localStorage.clear();
});

function renderResultsPage() {
  return render(
    <main>
      <ResultsPage />
    </main>,
  );
}

describe('ResultsPage', () => {
  it('shows the empty-results message without a visible status bar', () => {
    renderResultsPage();

    expect(screen.getByText('Results not calculated')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Results' })).toBeInTheDocument();
    expect(document.getElementById('statusbar').parentElement.parentElement).toHaveClass('hide');
  });

  it('reports an unavailable status when stored result metadata is malformed', () => {
    localStorage.setItem('results_html', '<p>Calculated result</p>');
    localStorage.setItem('data_end', '{');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    renderResultsPage();

    expect(screen.getByText('Calculated result')).toBeInTheDocument();
    expect(screen.getByText('Failed: Results status unavailable')).toBeInTheDocument();
    expect(warn).toHaveBeenCalledWith('Could not parse calculation result status.', expect.any(SyntaxError));

    warn.mockRestore();
  });

  it('preserves literal placeholder-like text in a calculation failure message', () => {
    localStorage.setItem('results_html', '<p>Calculated result</p>');
    localStorage.setItem('data_end', JSON.stringify({ failedMsg: 'Missing value: ${account_name}' }));

    renderResultsPage();

    expect(screen.getByText('Failed: Missing value: ${account_name}')).toBeInTheDocument();
  });
});
