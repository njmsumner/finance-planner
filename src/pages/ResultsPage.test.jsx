import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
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

  it('compares the last saved financial snapshot in each calendar year', () => {
    localStorage.setItem('results_html', '<p>Calculated result</p>');
    localStorage.setItem('data_end', JSON.stringify({ failedMsg: '' }));
    localStorage.setItem(
      'results_json',
      JSON.stringify({
        format: 'finance-planner-results',
        version: 1,
        status: { state: 'success', message: null },
        monthlyResults: [
          { date: '01/01/2024', totals: { cashBalance: 1000, debtBalance: 500, propertyEquity: 250, netWorth: 750 } },
          { date: '01/12/2024', totals: { cashBalance: 1200, debtBalance: 400, propertyEquity: 300, netWorth: 1100 } },
          { date: '01/01/2025', totals: { cashBalance: 1300, debtBalance: 300, propertyEquity: 350, netWorth: 1350 } },
          { date: '01/11/2025', totals: { cashBalance: 1450, debtBalance: 250, propertyEquity: 400, netWorth: 1600 } },
        ],
      }),
    );

    renderResultsPage();

    const table = screen.getByRole('table', { name: 'Year-over-year comparison' });
    expect(table.querySelector('caption')).not.toBeInTheDocument();
    const year2024 = within(table).getByRole('row', { name: /2024/ });
    const year2025 = within(table).getByRole('row', { name: /2025/ });
    expect(year2024).toHaveTextContent('£1,100.00');
    expect(year2025).toHaveTextContent('£1,600.00');
    expect(year2025).toHaveTextContent('£500.00');
    expect(screen.getByText(/last available result in each calendar year/i)).toBeInTheDocument();
  });

  it.each([
    ['malformed JSON', '{'],
    [
      'failed calculation',
      JSON.stringify({
        format: 'finance-planner-results',
        version: 1,
        status: { state: 'failed', message: 'Insufficient balance' },
        monthlyResults: [{ date: '01/01/2025', totals: { netWorth: 1000 } }],
      }),
    ],
  ])('omits the comparison for %s', (_description, serializedResults) => {
    localStorage.setItem('results_json', serializedResults);

    renderResultsPage();

    expect(screen.queryByRole('table', { name: 'Year-over-year comparison' })).not.toBeInTheDocument();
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
