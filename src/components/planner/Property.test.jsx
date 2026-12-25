import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Property from './Property.jsx';

const PROPERTY_NUMBER = 1;
const PROPERTY_STORAGE_KEY = `property${PROPERTY_NUMBER}`;
const SAVED_PROPERTY = {
  property_name: 'House',
  property_value: '500000',
  loan_amount: '400000',
  monthly_payment: '2500',
  interest_rate: '3.5',
  appreciation_rate: '2.0',
  monthly_overpayment: 0,
  cost: 0,
  enabled: true,
};

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

function renderProperty(removeProperty = vi.fn()) {
  localStorage.setItem(PROPERTY_STORAGE_KEY, JSON.stringify(SAVED_PROPERTY));

  const view = render(
    <main>
      <Property num={PROPERTY_NUMBER} removeProperty={removeProperty} />
    </main>,
  );

  return { ...view, removeProperty };
}

describe('Property', () => {
  it('renders saved property details in the property panel', () => {
    const { container } = renderProperty();

    const panel = container.querySelector('.panelitem');
    expect(panel).toBeInTheDocument();
    expect(panel).toHaveAttribute('data-id', PROPERTY_STORAGE_KEY);
    expect(panel).toHaveAttribute('data-help', 'property');

    expect(screen.getByRole('textbox', { name: 'Property 1 name' })).toHaveValue(SAVED_PROPERTY.property_name);
    expect(screen.getByRole('textbox', { name: 'Property 1 property value' })).toHaveValue(
      SAVED_PROPERTY.property_value,
    );
    expect(screen.getByRole('textbox', { name: 'Property 1 loan amount' })).toHaveValue(SAVED_PROPERTY.loan_amount);
    expect(screen.getByRole('textbox', { name: 'Property 1 monthly payment' })).toHaveValue(
      SAVED_PROPERTY.monthly_payment,
    );
    expect(screen.getByRole('checkbox', { name: 'Property 1 already purchased' })).toBeChecked();
  });

  it('persists changes to the property name and enabled state', () => {
    renderProperty();

    fireEvent.change(screen.getByRole('textbox', { name: 'Property 1 name' }), {
      target: { value: 'Rental Home' },
    });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Property 1 already purchased' }));

    expect(JSON.parse(localStorage.getItem(PROPERTY_STORAGE_KEY))).toMatchObject({
      property_name: 'Rental Home',
      enabled: false,
    });
  });

  it('uses defaults and warns when saved property data is malformed', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    localStorage.setItem(PROPERTY_STORAGE_KEY, '{invalid json');

    render(
      <main>
        <Property num={PROPERTY_NUMBER} removeProperty={vi.fn()} />
      </main>,
    );

    expect(screen.getByRole('textbox', { name: 'Property 1 name' })).toHaveValue('');
    expect(screen.getByRole('checkbox', { name: 'Property 1 already purchased' })).toBeChecked();
    expect(warn).toHaveBeenCalledWith(
      `Could not load saved property: ${PROPERTY_STORAGE_KEY}`,
      expect.any(SyntaxError),
    );
  });

  it('normalizes missing and incorrectly typed saved fields', () => {
    localStorage.setItem(
      PROPERTY_STORAGE_KEY,
      JSON.stringify({
        property_name: { text: 'Not a string' },
        property_value: 250000,
        interest_rate: null,
        enabled: 'false',
        monthly_overpayment: 'invalid',
      }),
    );

    render(
      <main>
        <Property num={PROPERTY_NUMBER} removeProperty={vi.fn()} />
      </main>,
    );

    expect(screen.getByRole('textbox', { name: 'Property 1 name' })).toHaveValue('');
    expect(screen.getByRole('textbox', { name: 'Property 1 property value' })).toHaveValue('250000');
    expect(screen.getByRole('spinbutton', { name: 'Property 1 interest rate' })).toHaveValue(null);
    expect(screen.getByRole('checkbox', { name: 'Property 1 already purchased' })).toBeChecked();
    expect(JSON.parse(localStorage.getItem(PROPERTY_STORAGE_KEY))).toMatchObject({
      property_name: '',
      property_value: '250000',
      interest_rate: '',
      enabled: true,
      monthly_overpayment: 0,
    });
  });

  it('ignores edits with an unknown field id', () => {
    renderProperty();

    const nameInput = screen.getByRole('textbox', { name: 'Property 1 name' });
    nameInput.dataset.id = 'unexpected_field';
    fireEvent.change(nameInput, { target: { value: 'Unexpected value' } });

    expect(JSON.parse(localStorage.getItem(PROPERTY_STORAGE_KEY))).toEqual(SAVED_PROPERTY);
  });

  it('calls removeProperty when the delete button is clicked', () => {
    const removeProperty = vi.fn();
    renderProperty(removeProperty);

    fireEvent.click(screen.getByRole('button', { name: 'Delete property 1' }));

    expect(removeProperty).toHaveBeenCalledOnce();
  });
});
