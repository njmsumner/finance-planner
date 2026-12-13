import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { MemoryRouter } from 'react-router-dom';
import HomePage from './HomePage.jsx';

describe('HomePage', () => {
  it('renders the home content and version status bar', () => {
    render(
      <MemoryRouter>
        <main>
          <HomePage />
        </main>
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'Finance Planner' })).toBeInTheDocument();
    expect(screen.getByText('Predict your finances').closest('p')).toHaveTextContent(
      /Predict your finances based on your current balances, rate of savings, loans and mortgages/,
    );
    expect(document.getElementById('statusbar')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'React' })).toBeInTheDocument();
  });
});
