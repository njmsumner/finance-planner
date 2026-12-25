import { afterEach, describe, expect, it, vi } from 'vitest';
import { Utils } from './utils.js';

describe('number and text formatting', () => {
  it('formats grouped numbers and byte sizes', () => {
    expect(Utils().formatNumber(1_234_567)).toBe('1,234,567');
    expect(Utils().formatNumber(-1234)).toBe('-1,234');
    expect(Utils().formatNumber('12k')).toBe('12,000');
    expect(Utils().formatBytes(0)).toBe('0 bytes');
    expect(Utils().formatBytes(1024)).toBe('1 KB');
    expect(Utils().formatBytes(1536, 1)).toBe('1.5 KB');
    expect(Utils().formatBytes(1536, -1)).toBe('2 KB');
  });

  it('normalizes title case, capitalization and numeric strings', () => {
    expect(Utils().toTitleCase('cash payment')).toBe('Cash Payment');
    expect(Utils().toTitleCase('')).toBe('');
    expect(Utils().capitalize('planner')).toBe('Planner');
    expect(Utils().capitalize('')).toBe('');
    expect(Utils().parseNumber('£1,234.50')).toBe(123450);
    expect(Utils().parseNumber('')).toBe(0);
    expect(Utils().parseNumber(null)).toBe(0);
    expect(Utils().parseNumber(42)).toBe(42);
  });
});

describe('collection helpers', () => {
  it('removes numeric keys and returns the first item when present', () => {
    const items = [1, 2, 3];
    expect(Utils().removeNumericKey(items, '2')).toEqual([1, 3]);
    expect(Utils().removeNumericKey(items, '8')).toEqual([1, 3]);
    expect(Utils().getFirstItem(items)).toBe(1);
    expect(Utils().getFirstItem([])).toBeNull();
  });

  it('cleans nullish properties and finds numeric or exact keys', () => {
    const values = { nullValue: null, undefinedValue: undefined, kept: 0 };
    expect(Utils().cleanObjectNulls(values)).toEqual({
      nullValue: '',
      undefinedValue: '',
      kept: 0,
    });

    const items = [{ id: '12' }, { id: 'named' }];
    expect(Utils().findObjectWithKey(items, 'id', 12)).toBe(items[0]);
    expect(Utils().findObjectWithKey(items, 'id', 'named')).toBe(items[1]);
    expect(Utils().findObjectWithKey(items, 'id', 'missing')).toBeNull();
  });

  it.each([
    ['alpha', 'user.name', [{ user: { name: 'beta' } }, { user: { name: 'Alpha' } }], ['Alpha', 'beta']],
    ['numeric', 'value', [{ value: '10' }, { value: '2' }], ['2', '10']],
    ['numeric-desc', 'value', [{ value: '2' }, { value: '10' }], ['10', '2']],
    ['date', 'date', [{ date: '2025-02-01' }, { date: '2025-01-01' }], ['2025-01-01', '2025-02-01']],
  ])('sorts nested values in %s order', (mode, key, values, expected) => {
    expect(
      Utils()
        .sortObjectsByKey(values, key, mode)
        .map((item) => Utils().getDescendantProp(item, key)),
    ).toEqual(expected);
  });

  it('returns undefined for a missing nested property', () => {
    expect(Utils().getDescendantProp({ user: {} }, 'user.name')).toBeUndefined();
  });
});

describe('financial helpers', () => {
  it('calculates payments and rounds monthly interest increases to cents', () => {
    expect(Utils().PMT(1, 1, 100, 20, 0)).toBe(180);
    expect(Utils().PMT(1, 1, 100, 20, 1)).toBe(90);
    expect(Utils().monthlyIncrease(1000, 12)).toBe(9.49);
    expect(Utils().monthlyIncrease(1000, 0)).toBe(0);
  });
});

describe('CSV export', () => {
  afterEach(() => {
    document.querySelector('main[data-test-csv]')?.remove();
  });

  it('quotes cell values and escapes embedded quotes', () => {
    const main = document.createElement('main');
    main.dataset.testCsv = 'true';
    main.innerHTML = `
      <table id="result_table">
        <thead><tr><th>Account</th><th>Balance</th></tr></thead>
        <tbody><tr><td>Current</td><td>£1,000 "new"</td></tr></tbody>
      </table>
    `;
    document.body.appendChild(main);

    let download;
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function () {
      download = { filename: this.download, url: this.getAttribute('href') };
    });

    Utils().exportCsv();

    expect(download.filename).toMatch(/^export_result_table_.+\.csv$/);
    const csv = decodeURIComponent(download.url.slice(download.url.indexOf(',') + 1));
    expect(csv).toBe('"Account","Balance"\n"Current","£1,000 ""new"""');
  });
});

describe('date field editing', () => {
  it('switches date inputs to editable text on double click and restores the date type on blur', async () => {
    const main = document.createElement('main');
    main.innerHTML = '<input aria-label="Start date" type="date" value="2025-01-01">';
    document.body.appendChild(main);
    const input = main.querySelector('input');
    const select = vi.spyOn(input, 'select');

    Utils().enableEditDateFields();
    input.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    expect(input.type).toBe('text');

    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(select).toHaveBeenCalledOnce();

    input.dispatchEvent(new Event('focusout', { bubbles: true }));
    expect(input.type).toBe('date');
    main.remove();
  });
});
