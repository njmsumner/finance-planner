import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Card from './Card';

describe('Card', () => {
  it('renders its children', () => {
    render(
      <main>
        <Card>
          <p>Plan details</p>
        </Card>
      </main>,
    );

    expect(screen.getByText('Plan details')).toBeInTheDocument();
  });
});
