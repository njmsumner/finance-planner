import { describe, expect, it } from 'vitest';
import { DateUtils } from './date-utils.js';

describe('DateUtils.monthsFromDate', () => {
  it('clamps month-end dates to the last valid day in the target month', () => {
    expect(DateUtils().monthsFromDate(new Date(2024, 0, 31), 1)).toBe('29/02/2024');
  });

  it('handles negative month offsets across year boundaries', () => {
    expect(DateUtils().monthsFromDate(new Date(2025, 0, 31), -1)).toBe('31/12/2024');
  });
});
