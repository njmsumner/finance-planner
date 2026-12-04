import { describe, expect, it } from 'vitest';
import {
  calculateAccumulation,
  calculateAmortization,
  calculateMortgagePayment,
  parseAmount,
} from './finance-calculations.js';

describe('mortgage payment calculations', () => {
  it('calculates the monthly payment and total interest for a fixed-rate loan', () => {
    expect(calculateMortgagePayment(100_000, 6, 120)).toEqual({
      monthlyPayment: expect.closeTo(1110.205019416512, 6),
      totalInterest: expect.closeTo(33224.602329981426, 6),
    });
  });

  it('handles a zero-interest loan without division by zero', () => {
    expect(calculateMortgagePayment(12_000, 0, 12)).toEqual({
      monthlyPayment: 1000,
      totalInterest: 0,
    });
  });

  it('rejects a non-positive term', () => {
    expect(() => calculateMortgagePayment(12_000, 5, 0)).toThrow(RangeError);
  });

  it.each([-1, 0, 1.5])('rejects invalid term duration %s months', (months) => {
    expect(() => calculateMortgagePayment(12_000, 5, months)).toThrow(RangeError);
  });

  it('rejects a negative interest rate', () => {
    expect(() => calculateMortgagePayment(12_000, -1, 12)).toThrow(RangeError);
  });
});

describe('amortization calculations', () => {
  it('calculates the present balance of the remaining payments', () => {
    expect(calculateAmortization(100_000, 6, 1200, 12)).toEqual({
      amountPaid: expect.closeTo(86057.2815198206, 6),
      amountRemaining: expect.closeTo(13942.7184801794, 6),
    });
  });

  it('handles zero-interest amortization', () => {
    expect(calculateAmortization(100_000, 0, 1100, 12)).toEqual({
      amountPaid: 86800,
      amountRemaining: 13200,
    });
  });

  it.each([-1, 0, 1.5])('rejects invalid remaining duration %s months', (months) => {
    expect(() => calculateAmortization(100_000, 5, 1100, months)).toThrow(RangeError);
  });

  it('rejects a negative interest rate', () => {
    expect(() => calculateAmortization(100_000, -1, 1100, 12)).toThrow(RangeError);
  });
});

describe('savings accumulation', () => {
  it('compounds the starting balance annually over a month-based term', () => {
    expect(calculateAccumulation(1000, 12, 24)).toEqual({
      increase: expect.closeTo(254.4, 6),
      amount: expect.closeTo(1254.4, 6),
    });
  });

  it('rejects a negative duration', () => {
    expect(() => calculateAccumulation(1000, 5, -1)).toThrow(RangeError);
  });
});

describe('parseAmount', () => {
  it('parses grouped currency input with decimal values', () => {
    expect(parseAmount('£12,345.67')).toBe(12345.67);
  });

  it('returns null for empty or invalid input', () => {
    expect(parseAmount('')).toBeNull();
    expect(parseAmount('12 pounds')).toBeNull();
  });
});
