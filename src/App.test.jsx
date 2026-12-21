import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import App from './App';

describe('App', () => {
  it('renders the page for a known route', () => {
    render(
      <MemoryRouter initialEntries={['/planner']}>
        <App />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'Accounts' })).toBeInTheDocument();
  });

  it('redirects unknown routes to the home page', () => {
    render(
      <MemoryRouter initialEntries={['/unknown-route']}>
        <App />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'Welcome to Finance Planner' })).toBeInTheDocument();
  });
});
