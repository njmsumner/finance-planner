function toFiniteNumber(value, name) {
  if (value === '' || value === null || value === undefined) {
    throw new TypeError(`${name} must be a finite number`);
  }

  const number = Number(value);
  if (!Number.isFinite(number)) {
    throw new TypeError(`${name} must be a finite number`);
  }
  return number;
}

function validateNonNegative(value, name) {
  const number = toFiniteNumber(value, name);
  if (number < 0) throw new RangeError(`${name} cannot be negative`);
  return number;
}

function validateMonths(value, { allowZero = false } = {}) {
  const months = toFiniteNumber(value, 'months');
  if (!Number.isInteger(months) || months < (allowZero ? 0 : 1)) {
    throw new RangeError(`months must be a ${allowZero ? 'non-negative' : 'positive'} integer`);
  }
  return months;
}

/** Calculate the fixed monthly payment and total interest for a loan. */
export function calculateMortgagePayment(principal, annualRatePercent, months) {
  const amount = validateNonNegative(principal, 'principal');
  const annualRate = validateNonNegative(annualRatePercent, 'annual interest rate');
  const termMonths = validateMonths(months);
  const monthlyRate = annualRate / 1200;

  const monthlyPayment =
    monthlyRate === 0 ? amount / termMonths : (amount * monthlyRate) / (1 - (1 + monthlyRate) ** -termMonths);
  const rawInterest = monthlyPayment * termMonths - amount;

  return {
    monthlyPayment,
    totalInterest: Math.abs(rawInterest) < 1e-9 ? 0 : rawInterest,
  };
}

/** Estimate the balance represented by the remaining scheduled payments. */
export function calculateAmortization(principal, annualRatePercent, monthlyPayment, months) {
  const amount = validateNonNegative(principal, 'principal');
  const annualRate = validateNonNegative(annualRatePercent, 'annual interest rate');
  const payment = validateNonNegative(monthlyPayment, 'monthly payment');
  const remainingMonths = validateMonths(months);
  const monthlyRate = annualRate / 1200;

  const amountRemaining =
    monthlyRate === 0
      ? payment * remainingMonths
      : (payment * (1 - (1 + monthlyRate) ** -remainingMonths)) / monthlyRate;

  return {
    amountPaid: amount - amountRemaining,
    amountRemaining,
  };
}

/** Calculate annual-compound growth over a term expressed in months. */
export function calculateAccumulation(principal, annualRatePercent, months) {
  const amount = validateNonNegative(principal, 'principal');
  const annualRate = toFiniteNumber(annualRatePercent, 'annual interest rate');
  if (annualRate < -100) throw new RangeError('annual interest rate cannot be below -100%');
  const termMonths = validateMonths(months, { allowZero: true });
  const endingAmount = amount * (1 + annualRate / 100) ** (termMonths / 12);

  return {
    increase: endingAmount - amount,
    amount: endingAmount,
  };
}

/** Parse user-entered amounts such as "£12,345.67" without losing cents. */
export function parseAmount(value) {
  if (value === null || value === undefined || String(value).trim() === '') return null;
  const normalized = String(value)
    .trim()
    .replace(/[£,\s]/g, '');
  if (!/^-?(?:\d+\.?\d*|\.\d+)$/.test(normalized)) return null;
  const amount = Number(normalized);
  return Number.isFinite(amount) ? amount : null;
}
