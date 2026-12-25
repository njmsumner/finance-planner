import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ShowHtml from './ShowHtml.jsx';

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function renderShowHtml(filename) {
  return render(
    <main>
      <ShowHtml filename={filename} />
    </main>,
  );
}

describe('ShowHtml', () => {
  it('renders the body of fetched help content', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        text: async () => '<html><body><h2>Help content</h2></body></html>',
      }),
    );

    renderShowHtml('events1');

    expect(await screen.findByRole('heading', { name: 'Help content' })).toBeInTheDocument();
  });

  it('falls back to saved html when extHTML is not a string', () => {
    localStorage.setItem(
      'html_events1',
      JSON.stringify({
        extHTML: 42,
        html: '<p>Saved help content</p>',
      }),
    );
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    renderShowHtml('events1');

    expect(screen.getByText('Saved help content')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('reports an invalid filename without fetching', () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    renderShowHtml('  ');

    expect(screen.getByRole('alert')).toHaveTextContent('filename is required');
    expect(screen.getByRole('alert')).toHaveAttribute('aria-live', 'assertive');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('clears a previous filename error when the filename changes', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce({ ok: false })
        .mockResolvedValueOnce({
          ok: true,
          text: async () => '<p>Loaded help</p>',
        }),
    );

    const { rerender } = renderShowHtml('missing');
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load missing help content');
    expect(screen.getByRole('alert')).toHaveAttribute('aria-live', 'assertive');

    rerender(
      <main>
        <ShowHtml filename="available" />
      </main>,
    );

    expect(await screen.findByText('Loaded help')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
  });
});
