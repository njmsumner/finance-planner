import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Layout from './Layout.jsx';

function renderLayout(children) {
  return render(
    <MemoryRouter>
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
});
