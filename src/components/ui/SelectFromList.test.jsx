import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SelectFromList from './SelectFromList.jsx';

describe('SelectFromList', () => {
  beforeEach(() => localStorage.clear());

  it('renders the select from list component', () => {
    const inputChangeHandler = vi.fn();

    render(
      <main>
        <SelectFromList
          title="Select Item"
          names={[{ id: 1, name: 'Option A' }, { id: 2, name: 'Option B' }, { id: 3, name: 'Option C' }]}
          val="1"
          data-id="test-id"
          data-key="test"
          inputChangeHandler={inputChangeHandler}
        />
      </main>
    );

    const select = screen.getByRole('combobox', { name: /Select Item/ });
    expect(select).toBeInTheDocument();
    expect(select).toHaveAttribute('data-key', 'test');
    expect(select).toHaveAttribute('data-id', 'test-id');
  });

  it('calls inputChangeHandler with the selected id and value', async () => {
    const user = userEvent.setup();
    const mockHandler = vi.fn();
    render(
      <main>
        <SelectFromList
          title="Test"
          names={[{ id: 1, name: 'Option A' }, { id: 2, name: 'Option B' }]}
          val="1"
          data-id="test-id"
          data-key="test"
          inputChangeHandler={mockHandler}
        />
      </main>
    );

    const select = screen.getByRole('combobox', { name: /Test/ });
    await user.selectOptions(select, '2');
    expect(mockHandler).toHaveBeenCalledWith('test-id', '2');
  });
});
