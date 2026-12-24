import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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

  it('navigates from saved plans to import without leaving the app', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/plans']}>
        <App />
      </MemoryRouter>,
    );

    await user.click(await screen.findByRole('button', { name: 'Import' }));

    expect(await screen.findByRole('heading', { name: 'Import Page' })).toBeInTheDocument();
  });
});
