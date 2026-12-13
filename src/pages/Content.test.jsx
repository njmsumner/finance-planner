import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Content from './Content.jsx';

function renderContent(contentid = 'home1') {
  return render(
    <MemoryRouter>
      <main>
        <Content contentid={contentid} />
      </main>
    </MemoryRouter>,
  );
}

describe('Content', () => {
  it('links to the planner', () => {
    renderContent();

    expect(screen.getByRole('link', { name: 'Go to Planner' })).toHaveAttribute('href', '/planner');
  });

  it('adds introductory paragraphs to steps 3 and 4', () => {
    renderContent();

    expect(
      screen.getByText('Choose how far ahead to project, then see how your finances may change over time.').tagName,
    ).toBe('P');
    expect(
      screen.getByText(/Wondering how a different choice could affect your future/).tagName,
    ).toBe('P');
  });

  it('renders home instructions for the supported content ID', () => {
    renderContent();

    expect(screen.getByText('Predict your finances').closest('p')).toHaveTextContent(
      /Predict your finances based on your current balances, rate of savings, loans and mortgages/,
    );
    expect(screen.getByText('How to use Finance Planner')).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(4);
    expect(
      screen.getByRole('heading', { name: 'Enter your finances' }).closest('article'),
    ).toHaveTextContent(/Bank balances\/Other Incomes\./);
    const eventsStep = screen.getByRole('heading', { name: 'Schedule events' }).closest('article');
    expect(eventsStep).toHaveTextContent(/Account events - payments, receipts, transfers and savings changes/);
    expect(eventsStep).not.toHaveTextContent(/Select your planning period/);
    const planningAndReportsStep = screen.getByRole('heading', { name: 'Explore your reports' }).closest('article');
    expect(planningAndReportsStep).toHaveTextContent(
      /Set the planning period in months or years, and add a plan name and description so you can find it later/,
    );
    expect(planningAndReportsStep).toHaveTextContent(
      /Review your projected results month by month or year by year to spot changes in your finances/,
    );
    expect(planningAndReportsStep).toHaveTextContent(/Export a copy in CSV or HTML format for later review/);
    const scenariosStep = screen.getByRole('heading', { name: 'Compare scenarios' }).closest('article');
    expect(scenariosStep).toHaveTextContent(/Try alternative assumptions and see how the results change/);
    expect(scenariosStep).toHaveTextContent(/save each version as a separate plan/);
    expect(scenariosStep).toHaveTextContent(/Compare projected totals and gains/);
  });

  it.each([null, '', 'unsupported', {}])(
    'renders nothing for an unsupported content ID (%s)',
    (contentid) => {
      const { container } = renderContent(contentid);

      expect(container.querySelector('main')).toBeEmptyDOMElement();
    },
  );
});
