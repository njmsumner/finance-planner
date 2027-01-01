import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DateUtils } from '../../utils/date-utils.js';
import ConfirmationDialog from '../ui/ConfirmationDialog.jsx';
import Scenarios from './Scenarios.jsx';

const savedPlan = {
  user: {
    safe_name: 'SavedPlan',
    scenario_name: 'Saved plan',
    startdate: '2024-01-01',
    description: '',
    accounts: [],
    loans: [],
    properties: [],
    events: [],
  },
  result_data: {
    final_total: 1000,
    gain_total: 100,
    gain_month: 10,
    months: 12,
    failedMsg: '',
    data_end: { newDate: '01/01/2025', gain_month: 10 },
  },
};

const savedPlanWithoutResults = { ...savedPlan };
delete savedPlanWithoutResults.result_data;

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem('cfg_SavedPlan', JSON.stringify(savedPlan));
  localStorage.setItem('user', '{"scenario_name":"Current plan"}');
  localStorage.setItem('account1', '{"balance":1000}');
  localStorage.setItem('tool_Panel', '{"loan_amount":"25000"}');
  localStorage.setItem('sortOrder', 'startdate');
});

describe('Saved plans', () => {
  it('clears saved plans only after an explicit accessible confirmation', async () => {
    const user = userEvent.setup();
    render(
      <main>
        <Scenarios />
        <ConfirmationDialog />
        <div id="statusbar" />
      </main>,
    );

    expect(await screen.findByText('Saved plan')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear' }));

    const dialog = await screen.findByRole('dialog', { name: 'Delete all saved plans?' });
    expect(dialog).toHaveTextContent('This will permanently delete every saved plan.');
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
    expect(localStorage.getItem('cfg_SavedPlan')).not.toBeNull();

    await user.click(screen.getByRole('button', { name: 'Delete all plans' }));

    expect(localStorage.getItem('cfg_SavedPlan')).toBeNull();
    expect(localStorage.getItem('user')).toBe('{"scenario_name":"Current plan"}');
    expect(localStorage.getItem('account1')).toBe('{"balance":1000}');
    expect(localStorage.getItem('tool_Panel')).toBe('{"loan_amount":"25000"}');
    expect(localStorage.getItem('sortOrder')).toBe('startdate');
  });

  it('exports saved plans as a JSON download', async () => {
    const user = userEvent.setup();
    let download;
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function () {
      download = { filename: this.download, url: this.getAttribute('href') };
    });
    render(
      <main>
        <Scenarios />
        <div id="statusbar" />
      </main>,
    );

    await user.click(screen.getByRole('button', { name: 'Export' }));

    expect(download.filename).toBe('plans.json');
    const exportedPlans = JSON.parse(decodeURIComponent(download.url.slice(download.url.indexOf(',') + 1)));
    expect(exportedPlans).toEqual([savedPlanWithoutResults]);
    expect(exportedPlans[0]).not.toHaveProperty('result_data');
  });

  it('exports one saved plan without loading it', async () => {
    const user = userEvent.setup();
    const downloadClick = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function () {
      this.dataset.downloadUrl = this.getAttribute('href');
    });
    const plannerNavigation = vi.fn();
    render(
      <main>
        <Scenarios />
        <button id="menu_planner" type="button" aria-label="Planner navigation" onClick={plannerNavigation} />
        <div id="statusbar" />
      </main>,
    );

    await user.click(screen.getByRole('button', { name: 'Export plan Saved plan' }));

    const anchor = downloadClick.mock.instances[0];
    const exportedPlan = JSON.parse(
      decodeURIComponent(anchor.dataset.downloadUrl.slice(anchor.dataset.downloadUrl.indexOf(',') + 1)),
    );
    expect(anchor.download).toBe('SavedPlan.json');
    expect(exportedPlan).toEqual(savedPlanWithoutResults);
    expect(exportedPlan).not.toHaveProperty('result_data');
    expect(plannerNavigation).not.toHaveBeenCalled();
  });

  it('announces failures attached to a saved plan as an alert', async () => {
    localStorage.setItem(
      'cfg_SavedPlan',
      JSON.stringify({
        ...savedPlan,
        result_data: {
          ...savedPlan.result_data,
          failedMsg: 'Mortgage already settled Home',
        },
      }),
    );

    render(
      <main>
        <Scenarios />
        <div id="statusbar" />
      </main>,
    );

    expect(await screen.findByRole('alert')).toHaveTextContent('Mortgage already settled Home');
    expect(screen.getByRole('alert')).toHaveAttribute('aria-live', 'assertive');
  });

  it('skips malformed saved plans without blocking valid plans', async () => {
    localStorage.setItem('cfg_BrokenJson', '{');
    localStorage.setItem('cfg_Empty', 'null');
    localStorage.setItem('cfg_Incomplete', JSON.stringify({ user: {} }));
    localStorage.setItem(
      'cfg_DanglingEvent',
      JSON.stringify({
        ...savedPlan,
        user: { ...savedPlan.user, events: ['missing'] },
      }),
    );
    localStorage.setItem(
      'cfg_BlankName',
      JSON.stringify({
        ...savedPlan,
        user: { ...savedPlan.user, safe_name: '   ' },
      }),
    );
    localStorage.setItem(
      'cfg_InvalidResults',
      JSON.stringify({
        ...savedPlan,
        result_data: { ...savedPlan.result_data, data_end: null },
      }),
    );
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});

    render(
      <main>
        <Scenarios />
        <div id="statusbar" />
      </main>,
    );

    expect(await screen.findByText('Saved plan')).toBeInTheDocument();
    expect(screen.queryByText('There are no saved plans')).not.toBeInTheDocument();
    expect(warning).toHaveBeenCalledTimes(6);
    warning.mockRestore();
  });

  it('lists and loads an imported config-only plan with a default start date', async () => {
    localStorage.setItem(
      'cfg_ExamplePlan',
      JSON.stringify({
        user: {
          safe_name: 'ExamplePlan',
          scenario_name: 'Example Plan',
        },
        account1: {
          balance: 1000,
        },
      }),
    );

    render(
      <main>
        <Scenarios />
        <button id="menu_planner" type="button" aria-label="Planner navigation" />
        <div id="statusbar" />
      </main>,
    );

    expect(await screen.findByRole('heading', { name: 'Example Plan' })).toBeInTheDocument();
    expect(screen.getByText('Not calculated yet.')).toBeInTheDocument();
    expect(screen.getByText('1 account, 0 events')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('heading', { name: 'Example Plan' }));

    expect(JSON.parse(localStorage.getItem('user')).startdate).toBe(DateUtils().getNextMonth());
  });
});
