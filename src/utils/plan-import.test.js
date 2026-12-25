import { beforeEach, describe, expect, it } from 'vitest';
import { importPlans, parsePlanImport, previewPlanImport } from './plan-import.js';

beforeEach(() => localStorage.clear());

const firstPlan = {
  user: { safe_name: 'FirstPlan', scenario_name: 'First Plan' },
  account1: { balance: 1000 },
};
const secondPlan = {
  user: { safe_name: 'SecondPlan', scenario_name: 'Second Plan' },
  account1: { balance: 2000 },
};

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

describe('previewPlanImport', () => {
  it('reports invalid records without saving valid records', () => {
    const preview = previewPlanImport(JSON.stringify([firstPlan, {}, secondPlan]));

    expect(preview.plans).toEqual([firstPlan, secondPlan]);
    expect(preview.issues).toEqual([
      {
        record: 2,
        message: 'Plan 2 must be a JSON object with a non-empty user.safe_name.',
      },
    ]);
    expect(preview.canImport).toBe(false);
    expect(localStorage.length).toBe(0);
  });

  it('rejects duplicate names within the import and existing storage keys', () => {
    const duplicateInput = previewPlanImport(JSON.stringify([firstPlan, firstPlan]));
    expect(duplicateInput.canImport).toBe(false);
    expect(duplicateInput.issues).toContainEqual({
      record: 2,
      message: 'Plan 2 uses duplicate saved-plan key "cfg_FirstPlan".',
    });

    localStorage.setItem('cfg_FirstPlan', 'keep this plan');
    const duplicateStored = previewPlanImport(JSON.stringify([firstPlan, secondPlan]));
    expect(duplicateStored.canImport).toBe(false);
    expect(duplicateStored.issues).toContainEqual({
      record: 1,
      message: 'Saved-plan key "cfg_FirstPlan" already exists. Rename or remove it before importing.',
    });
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

  it('does not import valid records when any record is invalid', () => {
    expect(() => importPlans(JSON.stringify([firstPlan, {}]))).toThrow(/user\.safe_name/i);
    expect(localStorage.getItem('cfg_FirstPlan')).toBeNull();
  });

  it('does not overwrite an existing saved plan or partially import other records', () => {
    localStorage.setItem('cfg_FirstPlan', 'existing content');

    expect(() => importPlans(JSON.stringify([firstPlan, secondPlan]))).toThrow(/already exists/i);
    expect(localStorage.getItem('cfg_FirstPlan')).toBe('existing content');
    expect(localStorage.getItem('cfg_SecondPlan')).toBeNull();
  });
});
