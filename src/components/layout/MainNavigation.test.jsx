import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import MainNavigation from './MainNavigation.jsx';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Planner', to: '/planner' },
  { label: 'Results', to: '/results' },
  { label: 'Plans', to: '/plans' },
  { label: 'Tools', to: '/tools' },
];

function renderNavigation(initialEntries = ['/']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <MainNavigation />
    </MemoryRouter>,
  );
}

describe('MainNavigation', () => {
  it('renders all five navigation destinations', () => {
    renderNavigation();

    NAV_LINKS.forEach(({ label }) => {
      expect(screen.getByRole('link', { name: label, exact: true })).toBeInTheDocument();
    });
  });

  it('links each destination to its existing route', () => {
    renderNavigation();

    NAV_LINKS.forEach(({ label, to }) => {
      const link = screen.getByRole('link', { name: label, exact: true });
      expect(link).toHaveAttribute('href', to === '/' ? '/' : to);
    });
  });

  it('marks the matching route as the current page', () => {
    renderNavigation(['/tools']);

    expect(screen.getByRole('link', { name: 'Tools' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: 'Home', exact: true })).not.toHaveAttribute(
      'aria-current',
    );
  });

  it('exposes the brand link and navigation region to assistive technology', () => {
    renderNavigation();

    expect(
      screen.getByRole('link', { name: 'Finance Planner home' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('navigation', { name: 'Main navigation' }),
    ).toBeInTheDocument();
  });
});
