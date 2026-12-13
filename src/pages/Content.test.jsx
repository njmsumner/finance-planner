import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import Content from './Content.jsx';

describe('Content', () => {
  it('renders home instructions for the supported content ID', () => {
    render(
      <main>
        <Content contentid="home1" />
      </main>,
    );

    expect(screen.getByText('Predict your finances').closest('p')).toHaveTextContent(
      /Predict your finances based on your current balances, rate of savings, loans and mortgages/,
    );
    expect(screen.getByText('How to use Finance Planner')).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(4);
    expect(screen.getByText('bank balances').tagName).toBe('STRONG');
    expect(screen.getByText('planning period').tagName).toBe('STRONG');
    expect(screen.getByText('account events').tagName).toBe('STRONG');
    expect(screen.getByText('loan payment events').tagName).toBe('STRONG');
    expect(screen.getByText('mortgage events').tagName).toBe('STRONG');
    expect(screen.getByText('target event').tagName).toBe('STRONG');
    expect(screen.getByText('monthly table').tagName).toBe('STRONG');
    expect(screen.getByText('scenario comparisons').tagName).toBe('STRONG');
    expect(
      screen.getByRole('heading', { name: 'Enter your finances' }).closest('article'),
    ).toHaveTextContent(/Add bank balances and savings amounts, plus loans and properties/);
    expect(
      screen.getByRole('heading', { name: 'Set up your plan' }).closest('article'),
    ).toHaveTextContent(
      /Select your planning period, then give your plan a name and description\. Schedule account events such as payments, receipts, transfers and savings changes; loan payment events such as starting a payment plan; and mortgage events such as remortgaging, overpayments and settling a mortgage\. A target event shows whether your projection reaches a chosen total or balance, or has a property owned outright\./,
    );
    expect(
      screen.getByRole('heading', { name: 'Explore your reports' }).closest('article'),
    ).toHaveTextContent(/View financial projections in a monthly table and export reports as CSV or HTML/);
    expect(
      screen.getByRole('heading', { name: 'Compare scenarios' }).closest('article'),
    ).toHaveTextContent(/Adjust assumptions and review scenario comparisons/);
  });

  it.each([null, '', 'unsupported', {}])(
    'renders nothing for an unsupported content ID (%s)',
    (contentid) => {
      const { container } = render(
        <main>
          <Content contentid={contentid} />
        </main>,
      );

      expect(container.querySelector('main')).toBeEmptyDOMElement();
    },
  );
});
