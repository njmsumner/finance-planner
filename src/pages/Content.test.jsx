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
    expect(screen.getByText(/bank balances, savings amounts, loans and properties/)).toBeInTheDocument();
    expect(
      screen.getByText(/time periods and give your plan a name and description/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/table and export reports as CSV or HTML/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Adjust assumptions and review scenario comparisons/),
    ).toBeInTheDocument();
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
