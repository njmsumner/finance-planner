const DEFAULT_LOCALE = 'en-GB';
const DAY_IN_MS = 24 * 60 * 60 * 1000;
const DATE_SEPARATOR = '-';

function parseMonthOffset(value) {
  if (typeof value === 'number') return value;
  if (typeof value === 'string' && value.trim()) return Number(value);
  return Number.NaN;
}

function isValidDate(d) {
  return d instanceof Date && !Number.isNaN(d.getTime());
}

function toLocale(date, locale) {
  return date.toLocaleDateString(locale);
}

export function DateUtils() {
  const dateUtils = {
    locale: DEFAULT_LOCALE,

    monthsFromDate(startDate, months) {
      let baseDate = startDate ? new Date(startDate) : new Date();
      if (!isValidDate(baseDate)) {
        throw new TypeError('startDate must be a valid date');
      }
      const offset = parseMonthOffset(months);
      if (!Number.isInteger(offset)) {
        throw new TypeError('months must be an integer');
      }
      const targetMonth = new Date(baseDate.getFullYear(), baseDate.getMonth() + offset, 1);
      const finalDayOfMonth = new Date(targetMonth.getFullYear(), targetMonth.getMonth() + 1, 0).getDate();
      const result = new Date(
        targetMonth.getFullYear(),
        targetMonth.getMonth(),
        Math.min(baseDate.getDate(), finalDayOfMonth),
      );
      return toLocale(result, this.locale);
    },

    formatDateForInput(date = new Date()) {
      if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
        date = new Date();
      }
      return [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, '0'),
        String(date.getDate()).padStart(2, '0'),
      ].join(DATE_SEPARATOR);
    },

    formatDateLocale(date) {
      if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
        throw new TypeError('date must be a valid Date');
      }
      return toLocale(date, this.locale);
    },

    formatDateTimeLocale(date) {
      if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
        throw new TypeError('date must be a valid Date');
      }
      return `${date.toLocaleTimeString(this.locale)} ${toLocale(date, this.locale)}`;
    },

    formatDateFromString(value) {
      if (typeof value !== 'string') throw new TypeError('value must be a string');
      return this.formatDateForInput(this.parseDMY(value));
    },

    getNextMonth() {
      const now = new Date();
      const nextMonthDate = new Date(now.getFullYear(), now.getMonth() + 1, 1);
      return this.formatDateForInput(nextMonthDate);
    },

    daysDiff(date1, date2) {
      if (!(date1 instanceof Date) || Number.isNaN(date1.getTime())) {
        throw new TypeError('date1 must be a valid Date');
      }
      if (!(date2 instanceof Date) || Number.isNaN(date2.getTime())) {
        throw new TypeError('date2 must be a valid Date');
      }
      return (date2.getTime() - date1.getTime()) / DAY_IN_MS;
    },

    parseDMY(value) {
      if (typeof value !== 'string' || !value.trim()) return new Date(NaN);
      const parts = Array.from(value.split(/\D+/)).map(Number);
      const [day, month, year] = parts;
      return new Date(year, month - 1, day);
    },

    parseYMD(value) {
      if (typeof value !== 'string' || !value.trim()) return new Date(NaN);
      const parts = Array.from(value.split(/\D+/)).map(Number);
      const [year, month, day] = parts;
      return new Date(year, month - 1, day);
    },
  };

  return dateUtils;
}
