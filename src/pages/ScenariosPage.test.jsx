import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ScenariosPage from './ScenariosPage.jsx';

beforeEach(() => {
  localStorage.clear();
});

describe('Saved plans page', () => {
  it('renders saved plans and announces the current status', async () => {
    render(
      <main>
        <MemoryRouter>
          <ScenariosPage />
        </MemoryRouter>
      </main>,
    );

    expect(screen.getByRole('heading', { name: 'Saved Plans' })).toBeInTheDocument();
    expect(await screen.findByText('There are no saved plans')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('0 plans');
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite');
  });
});
