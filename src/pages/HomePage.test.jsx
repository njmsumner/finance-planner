import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import HomePage from './HomePage.jsx';

describe('HomePage', () => {
  it('renders the home content and version status bar', () => {
    render(
      <main>
        <HomePage />
      </main>,
    );

    expect(screen.getByRole('heading', { name: 'Home Page' })).toBeInTheDocument();
    expect(screen.getByText('Finance Planner').closest('p')).toHaveTextContent(
      /Finance Planner enables you to predict your finances/,
    );
    expect(document.getElementById('statusbar')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'React' })).toBeInTheDocument();
  });
});
