import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

vi.mock('../../../package.json', () => ({
  default: null,
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('Version', () => {
  it('uses safe defaults and normalizes the logo URL', async () => {
    vi.stubEnv('BASE_URL', '/custom-base');
    const { default: Version } = await import('./Version.jsx');

    render(
      <main>
        <Version />
      </main>,
    );

    expect(screen.getByText(/Finance Planner unknown/)).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'React' })).toHaveAttribute(
      'src',
      '/custom-base/logo192.png',
    );
  });
});
