import { describe, expect, it } from 'vitest';
import { DateUtils } from './date-utils.js';

describe('DateUtils.monthsFromDate', () => {
  const dateUtils = DateUtils();

  it('clamps month-end dates to the last valid day in the target month', () => {
    const result = dateUtils.monthsFromDate(new Date(2024, 0, 31), 1);

    expect(result).toBe('29/02/2024');
  });

  it('handles negative month offsets across year boundaries', () => {
    const result = dateUtils.monthsFromDate(new Date(2025, 0, 31), -1);

    expect(result).toBe('31/12/2024');
  });

  it('rejects invalid start dates', () => {
    expect(() => dateUtils.monthsFromDate(new Date('invalid'), 1)).toThrow(
      'startDate must be a valid date',
    );
  });

  it.each([1.5, '1.5', '1 month', '', null, true])(
    'rejects non-integer month offset %j',
    (months) => {
      expect(() => dateUtils.monthsFromDate(new Date(2024, 0, 15), months)).toThrow(
        'months must be an integer',
      );
    },
  );

  it('accepts integer month offsets supplied as strings', () => {
    const result = dateUtils.monthsFromDate(new Date(2024, 0, 15), '1');

    expect(result).toBe('15/02/2024');
  });
});
