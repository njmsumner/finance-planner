import { beforeEach, describe, expect, it } from 'vitest';
import { importPlans, parsePlanImport } from './plan-import.js';

beforeEach(() => localStorage.clear());

const firstPlan = { user: { safe_name: 'FirstPlan', scenario_name: 'First Plan' }, account1: { balance: 1000 } };
const secondPlan = { user: { safe_name: 'SecondPlan', scenario_name: 'Second Plan' }, account1: { balance: 2000 } };

describe('parsePlanImport', () => {
  it('accepts the exported array of saved plans', () => {
    expect(parsePlanImport(JSON.stringify([firstPlan, secondPlan]))).toEqual([firstPlan, secondPlan]);
  });

  it('accepts a single saved plan object', () => {
    expect(parsePlanImport(JSON.stringify(firstPlan))).toEqual([firstPlan]);
  });

  it('rejects invalid JSON and entries without a safe name', () => {
    expect(() => parsePlanImport('{broken')).toThrow(SyntaxError);
    expect(() => parsePlanImport(JSON.stringify([{ user: {} }]))).toThrow(/safe[_ ]name/i);
  });

  it('rejects an empty plan collection', () => {
    expect(() => parsePlanImport('[]')).toThrow(/does not contain any saved plans/i);
  });
});

describe('importPlans', () => {
  it('stores all valid plans without changing other browser data', () => {
    localStorage.setItem('tool_Panel', '{"rate":"3"}');

    expect(importPlans(JSON.stringify([firstPlan, secondPlan]))).toBe(2);
    expect(JSON.parse(localStorage.getItem('cfg_FirstPlan'))).toEqual(firstPlan);
    expect(JSON.parse(localStorage.getItem('cfg_SecondPlan'))).toEqual(secondPlan);
    expect(localStorage.getItem('tool_Panel')).toBe('{"rate":"3"}');
  });
});
