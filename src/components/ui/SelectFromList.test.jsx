import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SelectFromList from './SelectFromList.jsx';

const OPTIONS = [
  { id: 1, name: 'Option A' },
  { id: 2, name: 'Option B' },
  { id: 3, name: 'Option C' },
];

const renderSelectFromList = (props) =>
  render(
    <main>
      <SelectFromList {...props} />
    </main>
  );

describe('SelectFromList', () => {
  it('renders the select from list component', () => {
    const inputChangeHandler = vi.fn();

    renderSelectFromList({
      title: 'Select Item',
      names: OPTIONS,
      val: '1',
      'data-id': 'test-id',
      'data-key': 'test',
      inputChangeHandler,
    });

    const select = screen.getByRole('combobox', { name: /Select Item/ });
    expect(select).toBeInTheDocument();
    expect(select).toHaveValue('1');
    expect(select).toHaveAttribute('data-key', 'test');
    expect(select).toHaveAttribute('data-id', 'test-id');
  });

  it('calls inputChangeHandler with the selected id and value', async () => {
    const user = userEvent.setup();
    const mockHandler = vi.fn();
    renderSelectFromList({
      title: 'Test',
      names: OPTIONS,
      val: '1',
      'data-id': 'test-id',
      'data-key': 'test',
      inputChangeHandler: mockHandler,
    });

    const select = screen.getByRole('combobox', { name: /Test/ });
    await user.selectOptions(select, '2');
    expect(mockHandler).toHaveBeenCalledWith('test-id', '2');
  });

  it('allows an empty selection when a blank option is enabled', () => {
    renderSelectFromList({
      title: 'Optional Item',
      names: OPTIONS,
      val: '',
      optBlank: true,
      inputChangeHandler: vi.fn(),
    });

    const select = screen.getByRole('combobox', { name: /Optional Item/ });
    expect(select).not.toBeRequired();
    expect(select).toHaveValue('');
  });

  it.each([undefined, null, [null]])('renders safely with invalid names: %j', (names) => {
    renderSelectFromList({
      title: 'Empty List',
      names,
      val: '',
    });

    expect(screen.getByRole('combobox', { name: /Empty List/ })).toBeInTheDocument();
  });
});
