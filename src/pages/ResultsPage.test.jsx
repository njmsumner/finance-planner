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

  it('announces successful calculation status as a polite status', () => {
    localStorage.setItem('results_html', '<p>Calculated result</p>');
    localStorage.setItem('data_end', JSON.stringify({ failedMsg: '' }));

    renderResultsPage();

    expect(screen.getByRole('status')).toHaveTextContent('Success');
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite');
  });

  it('downloads the saved structured result as versioned JSON', () => {
    const exportData = {
      format: 'finance-planner-results',
      version: 1,
      status: { state: 'success', message: null },
      monthlyResults: [{ month: 0, date: '01/01/2025' }],
    };
    localStorage.setItem('results_html', '<p>Calculated result</p>');
    localStorage.setItem('data_end', JSON.stringify({ failedMsg: '' }));
    localStorage.setItem('results_json', JSON.stringify(exportData));
    let download;
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function () {
      download = { filename: this.download, href: this.getAttribute('href') };
    });

    renderResultsPage();
    screen.getByRole('button', { name: 'JSON' }).click();

    expect(download.filename).toMatch(/^export_results_\d{4}-\d{2}-\d{2}\.json$/);
    expect(download.href).toMatch(/^data:application\/json;charset=utf-8,/);
    expect(JSON.parse(decodeURIComponent(download.href.split(',')[1]))).toEqual(exportData);
  });

  it('reports an unavailable status when stored result metadata is malformed', () => {
    localStorage.setItem('results_html', '<p>Calculated result</p>');
    localStorage.setItem('data_end', '{');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    renderResultsPage();

    expect(screen.getByText('Calculated result')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Failed: Results status unavailable');
    expect(screen.getByRole('alert')).toHaveAttribute('aria-live', 'assertive');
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
