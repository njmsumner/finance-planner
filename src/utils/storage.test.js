import { beforeEach, describe, expect, it } from 'vitest';
import { clearSavedPlans, readJson, writeJson } from './storage.js';

beforeEach(() => localStorage.clear());

describe('JSON storage helpers', () => {
  it('returns the provided fallback when no value exists', () => {
    const fallback = { enabled: true };
    expect(readJson('missing', fallback)).toBe(fallback);
  });

  it('returns the fallback for malformed stored JSON', () => {
    localStorage.setItem('broken', '{not valid');
    expect(readJson('broken', [])).toEqual([]);
  });

  it('writes and reads JSON values', () => {
    writeJson('settings', { months: 12 });
    expect(readJson('settings', null)).toEqual({ months: 12 });
  });

  it('clears saved plans without deleting current data or tool settings', () => {
    localStorage.setItem('cfg_plan-a', '{"plan":1}');
    localStorage.setItem('cfg_plan-b', '{"plan":2}');
    localStorage.setItem('user', '{"scenario_name":"Current plan"}');
    localStorage.setItem('account1', '{"balance":1000}');
    localStorage.setItem('tool_Panel', '{"loan_amount":"25000"}');
    localStorage.setItem('sortOrder', 'startdate');

    expect(clearSavedPlans()).toBe(2);
    expect(localStorage.getItem('cfg_plan-a')).toBeNull();
    expect(localStorage.getItem('cfg_plan-b')).toBeNull();
    expect(localStorage.getItem('user')).toBe('{"scenario_name":"Current plan"}');
    expect(localStorage.getItem('account1')).toBe('{"balance":1000}');
    expect(localStorage.getItem('tool_Panel')).toBe('{"loan_amount":"25000"}');
    expect(localStorage.getItem('sortOrder')).toBe('startdate');
  });
});
