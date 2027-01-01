import { readFileSync } from 'node:fs';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import HomePage from './HomePage.jsx';

function renderHomePage() {
  return render(
    <MemoryRouter>
      <main>
        <HomePage />
      </main>
    </MemoryRouter>,
  );
}

describe('HomePage', () => {
  it('renders the welcoming heading and intro', () => {
    renderHomePage();

    expect(screen.getByRole('heading', { name: 'Welcome to Finance Planner' })).toBeInTheDocument();
    expect(
      screen.getByText('Predict your finances based on your current balances, rate of savings, loans and mortgages.'),
    ).toBeInTheDocument();
  });

  it('renders action cards for main functions', () => {
    renderHomePage();

    expect(screen.getByRole('heading', { name: 'Planner' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Events' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Results' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Plans' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Tools' })).toBeInTheDocument();
  });

  it('links to the correct routes', () => {
    localStorage.setItem(
      'user',
      JSON.stringify({
        scenario_name: 'Test plan',
        startdate: '2027-01-01',
        total_months: 12,
      }),
    );

    renderHomePage();

    expect(screen.getByRole('link', { name: 'Open Planner' })).toHaveAttribute('href', '/planner');
    expect(screen.getByRole('link', { name: 'Open Events' })).toHaveAttribute('href', '/planner?pane=events');
    expect(screen.getByRole('link', { name: 'Open Results' })).toHaveAttribute('href', '/results');
    expect(screen.getByRole('link', { name: 'Open Plans' })).toHaveAttribute('href', '/plans');
    expect(screen.getByRole('link', { name: 'Open Tools' })).toHaveAttribute('href', '/tools');
    expect(screen.getByRole('link', { name: 'Continue planning' })).toHaveAttribute('href', '/planner');
  });

  it('shows an onboarding prompt when no plan is stored', () => {
    localStorage.removeItem('user');

    renderHomePage();

    expect(screen.getByText('No active plan')).toBeInTheDocument();
    expect(screen.getByText('Start a new plan in the Planner to track your finances.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Planner' })).toBeInTheDocument();
    expect(screen.queryByText(/Planning horizon/)).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Continue planning' })).not.toBeInTheDocument();
  });

  it('shows the planning horizon for a valid current plan', () => {
    localStorage.setItem(
      'user',
      JSON.stringify({
        scenario_name: 'Retirement',
        startdate: '2027-01-01',
        max_months: 12,
        max_years: 5,
        total_months: 60,
      }),
    );

    renderHomePage();

    expect(screen.getByText(/Planning horizon for/)).toHaveTextContent('Retirement');
    expect(screen.getByText(/Planning horizon for/)).toHaveTextContent('2027-01-01');
    expect(screen.getByText(/Planning horizon for/)).toHaveTextContent('2032-01-01');
    expect(screen.getByText(/Planning horizon for/)).toHaveTextContent('60 months');
    expect(screen.getByRole('heading', { name: 'Continue planning' })).toBeInTheDocument();
  });

  it('derives total_months from max_months when total_months is absent', () => {
    localStorage.setItem(
      'user',
      JSON.stringify({
        scenario_name: 'Short plan',
        startdate: '2027-01-01',
        max_months: 12,
        max_years: 0,
      }),
    );

    renderHomePage();

    expect(screen.getByText(/Planning horizon for/)).toHaveTextContent('12 months');
  });

  it('derives total_months from max_months when the stored total_months is zero', () => {
    localStorage.setItem(
      'user',
      JSON.stringify({
        scenario_name: 'Saved plan',
        startdate: '2027-01-01',
        max_months: 12,
        max_years: 0,
        total_months: 0,
      }),
    );

    renderHomePage();

    expect(screen.getByText(/Planning horizon for/)).toHaveTextContent('12 months');
    expect(screen.getByRole('heading', { name: 'Continue planning' })).toBeInTheDocument();
  });

  it.each([
    ['invalid JSON', '{invalid'],
    ['non-object JSON', '42'],
    ['array record', JSON.stringify([{ scenario_name: 'Plan' }])],
    ['missing scenario name', JSON.stringify({ startdate: '2027-01-01', total_months: 12 })],
    [
      'empty scenario name',
      JSON.stringify({
        scenario_name: '',
        startdate: '2027-01-01',
        total_months: 12,
      }),
    ],
    ['missing start date', JSON.stringify({ scenario_name: 'Plan', total_months: 12 })],
    ['missing duration', JSON.stringify({ scenario_name: 'Plan', startdate: '2027-01-01' })],
    [
      'partially numeric duration',
      JSON.stringify({
        scenario_name: 'Plan',
        startdate: '2027-01-01',
        max_months: '12months',
        max_years: 0,
      }),
    ],
    [
      'fractional duration',
      JSON.stringify({
        scenario_name: 'Plan',
        startdate: '2027-01-01',
        max_months: 0,
        max_years: 1.5,
      }),
    ],
  ])('shows an onboarding prompt when plan data is malformed (%s)', (_label, storedUser) => {
    localStorage.setItem('user', storedUser);

    renderHomePage();

    expect(screen.getByText('No active plan')).toBeInTheDocument();
    expect(screen.queryByText(/Planning horizon/)).not.toBeInTheDocument();
  });

  it('disables action-card lift motion for reduced-motion users', () => {
    const homePageStyles = readFileSync('src/pages/HomePage.module.css', 'utf8');

    expect(homePageStyles).toMatch(/@media\s*\(prefers-reduced-motion:\s*reduce\)/);
    expect(homePageStyles).toMatch(/\.actionCard\s*\{\s*transition:\s*none;/);
    expect(homePageStyles).toMatch(/\.actionCard:hover\s*\{\s*transform:\s*none;/);
  });
});
