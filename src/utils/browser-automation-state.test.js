import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  isFinancePlannerStorageKey,
  readPlannerState,
  resetPlannerState,
  setupDemoPlan,
} from '../../e2e/browser-automation-state.js';

const browserAutomationDocs = readFileSync(resolve(process.cwd(), 'docs/browser-automation.md'), 'utf8');

function documentedScript(sectionTitle) {
  const section = browserAutomationDocs.split(`## ${sectionTitle}`)[1]?.split(/\n## /, 1)[0];
  const script = section?.match(/^[ \t]*```js[ \t]*\r?\n([\s\S]*?)\r?\n[ \t]*```/m)?.[1];
  if (!script) throw new Error(`Missing JavaScript example in "${sectionTitle}" documentation.`);

  return script;
}

async function runDocumentedScript(script) {
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
  const runnableScript = script.replace(/await import\((['"])[^'"]+\1\)/, 'await importHelper()');
  if (runnableScript === script) throw new Error('Documented snippet must import the automation helper.');
  const logCalls = [];
  const reloads = [];
  const consoleStub = {
    log: (...args) => logCalls.push(args),
    table: (...args) => logCalls.push(args),
  };

  await new AsyncFunction(
    'location',
    'console',
    'importHelper',
    runnableScript,
  )(
    { reload: () => reloads.push(true) },
    consoleStub,
    async () => ({ setupDemoPlan, resetPlannerState, readPlannerState }),
  );

  return { logCalls, reloads };
}

beforeEach(() => {
  localStorage.clear();
});

describe('browser automation planner state', () => {
  it('loads the same demo plan and saved-plan state every time', () => {
    localStorage.setItem('user', '{"scenario_name":"Stale plan"}');
    localStorage.setItem('cfg_StalePlan', '{"old":true}');
    localStorage.setItem('tool_Panel', '{"old":true}');
    localStorage.setItem('unrelated-widget-state', 'keep me');

    const firstState = setupDemoPlan(localStorage);
    const secondState = setupDemoPlan(localStorage);

    expect(secondState).toEqual(firstState);
    expect(JSON.parse(localStorage.getItem('user'))).toMatchObject({
      scenario_name: 'Automation Demo Plan',
      safe_name: 'AutomationDemoPlan',
      startdate: '2027-02-01',
    });
    expect(Object.keys(secondState)).toContain('cfg_AutomationDemoPlan');
    expect(Object.keys(secondState)).not.toContain('cfg_StalePlan');
    expect(localStorage.getItem('unrelated-widget-state')).toBe('keep me');
  });

  it('cleans only app-owned keys and returns a verified empty state', () => {
    for (const key of [
      'user',
      'advanced',
      'current_plan',
      'data_start',
      'data_end',
      'results_html',
      'results_json',
      'account1',
      'loan-2',
      'property1',
      'event-3',
      'cfg_SavedPlan',
      'tool_Panel',
      'tool_defaults_version',
      'sortOrder',
    ]) {
      localStorage.setItem(key, 'owned');
    }
    localStorage.setItem('accounting-preferences', 'preserve');
    localStorage.setItem('third-party-state', 'preserve');

    const cleanup = resetPlannerState(localStorage);

    expect(cleanup.remainingState).toEqual({});
    expect(cleanup.removedKeys).toEqual(expect.arrayContaining(['user', 'cfg_SavedPlan', 'tool_Panel']));
    expect(localStorage.getItem('accounting-preferences')).toBe('preserve');
    expect(localStorage.getItem('third-party-state')).toBe('preserve');
    expect(readPlannerState(localStorage)).toEqual({});
  });

  it('recognizes exact Finance Planner storage keys without broad substring matches', () => {
    expect(isFinancePlannerStorageKey('account12')).toBe(true);
    expect(isFinancePlannerStorageKey('event-4')).toBe(true);
    expect(isFinancePlannerStorageKey('cfg_SavedPlan')).toBe(true);
    expect(isFinancePlannerStorageKey('tool_Panel')).toBe(true);
    expect(isFinancePlannerStorageKey('accounting-preferences')).toBe(false);
    expect(isFinancePlannerStorageKey('my_cfg_SavedPlan')).toBe(false);
  });

  it('runs the documented setup repeatedly and cleanup in a fresh page context', async () => {
    const setupScript = documentedScript('Load the demo plan');
    const cleanupScript = documentedScript('Clean up after a run');
    const helperImport = "await import('/finance-planner/e2e/browser-automation-state.js')";

    expect(setupScript).toContain(helperImport);
    expect(cleanupScript).toContain(helperImport);
    expect(setupScript).not.toMatch(/^\s*(?:const|let|var)\s+plannerAutomation\b/m);
    expect(cleanupScript).not.toMatch(/^\s*(?:const|let|var)\s+plannerAutomation\b/m);
    expect(cleanupScript).not.toContain('plannerAutomation');

    const firstSetup = await runDocumentedScript(setupScript);
    const firstState = readPlannerState(localStorage);
    const secondSetup = await runDocumentedScript(setupScript);

    expect(firstSetup.reloads).toHaveLength(1);
    expect(secondSetup.reloads).toHaveLength(1);
    expect(readPlannerState(localStorage)).toEqual(firstState);

    const cleanup = await runDocumentedScript(cleanupScript);

    expect(cleanup.reloads).toHaveLength(1);
    expect(cleanup.logCalls[0][1]).toEqual({});
    expect(cleanup.logCalls[1][0]).toEqual({});
    expect(readPlannerState(localStorage)).toEqual({});
  });
});
