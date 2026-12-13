import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import Layout from './Layout.jsx';

function renderLayout(children, initialEntries = ['/']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <Layout>{children}</Layout>
    </MemoryRouter>,
  );
}

describe('Layout', () => {
  it('renders navigation, page content, and the popup', () => {
    renderLayout(<h1>Planner content</h1>);

    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeInTheDocument();
    expect(screen.getByRole('main')).toContainElement(
      screen.getByRole('heading', { name: 'Planner content' }),
    );
    expect(screen.getByRole('dialog')).toHaveAccessibleName('Popup Title');
  });

  it('renders an empty main region when page content is absent', () => {
    renderLayout(null);

    expect(screen.getByRole('main')).toBeEmptyDOMElement();
  });

  it('marks the matching navigation route as active', () => {
    renderLayout(null, ['/planner']);

    expect(screen.getByRole('link', { name: 'Planner' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Home', exact: true })).not.toHaveAttribute(
      'aria-current',
    );
    expect(screen.getByRole('link', { name: 'Planner' })).toHaveAttribute('id', 'menu_planner');
  });
});
