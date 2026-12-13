const DEFAULT_LOCALE = 'en-GB';
const DAY_IN_MS = 24 * 60 * 60 * 1000;

function parseMonthOffset(value) {
  if (typeof value === 'number') return value;
  if (typeof value === 'string' && value.trim()) return Number(value);
  return Number.NaN;
}

export function DateUtils() {
  const dateUtils = {
    locale: DEFAULT_LOCALE,

    monthsFromDate(startDate, months) {
      const date = startDate ? new Date(startDate) : new Date();
      const offset = parseMonthOffset(months);
      if (Number.isNaN(date.getTime())) throw new TypeError('startDate must be a valid date');
      if (!Number.isInteger(offset)) throw new TypeError('months must be an integer');

      const targetMonth = new Date(date.getFullYear(), date.getMonth() + offset, 1);
      const finalDayOfMonth = new Date(
        targetMonth.getFullYear(),
        targetMonth.getMonth() + 1,
        0,
      ).getDate();
      const result = new Date(
        targetMonth.getFullYear(),
        targetMonth.getMonth(),
        Math.min(date.getDate(), finalDayOfMonth),
      );
      return result.toLocaleDateString(this.locale);
    },

    formatDateForInput(date = new Date()) {
      return [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, '0'),
        String(date.getDate()).padStart(2, '0'),
      ].join('-');
    },

    formatDateLocale(date) {
      return date.toLocaleDateString(this.locale);
    },

    formatDateTimeLocale(date) {
      return `${date.toLocaleTimeString(this.locale)} ${date.toLocaleDateString(this.locale)}`;
    },

    formatDateFromString(value) {
      return this.formatDateForInput(this.parseDMY(value));
    },

    getNextMonth() {
      const now = new Date();
      return this.formatDateForInput(new Date(now.getFullYear(), now.getMonth() + 1, 1));
    },

    daysDiff(date1, date2) {
      return (date2 - date1) / DAY_IN_MS;
    },

    parseDMY(value) {
      const [day, month, year] = value.split(/\D+/).map(Number);
      return new Date(year, month - 1, day);
    },

    parseYMD(value) {
      const [year, month, day] = value.split(/\D+/).map(Number);
      return new Date(year, month - 1, day);
    },
  };

  return dateUtils;
}
