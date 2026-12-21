import { describe, expect, it, vi } from 'vitest';
import PlannerForm from './PlannerForm';

describe('PlannerForm results table', () => {
	it('uses account names and falls back to numbered names when none are entered', () => {
		const planner = new PlannerForm({});
		planner.state = { accounts: [1, 2], loans: [], properties: [] };
		planner.newData = {
			accounts: [
				{ num: '1', account_name: 'Barclays' },
				{ num: '2', account_name: '' },
			],
		};
		planner.calcData = [];

		const table = planner.createTable();

		expect(table).toContain('Barclays Balance');
		expect(table).toContain('Barclays Save Rate');
		expect(table).toContain('Account 2 Balance');
		expect(table).toContain('Account 2 Save Rate');
		expect(table.indexOf('Total Save')).toBeLessThan(table.indexOf('Balance Growth'));
		expect(table.indexOf('Balance Growth')).toBeLessThan(table.indexOf('Total Balance'));
	});

	it('keeps calculated results available when optional JSON storage fails', () => {
		const main = document.createElement('main');
		const statusbar = document.createElement('div');
		statusbar.id = 'statusbar';
		main.append(statusbar);
		document.body.append(main);
		const originalSetItem = localStorage.setItem.bind(localStorage);
		vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (key, value) {
			if (key === 'results_json') {
				throw new DOMException('Storage quota exceeded', 'QuotaExceededError');
			}
			return originalSetItem(key, value);
		});
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		const togglePaneResults = vi.fn();
		const planner = new PlannerForm({ togglePaneResults, setModified: vi.fn() });
		planner.state = { scenario_name: '', accounts: [], loans: [], properties: [] };
		planner.newData = { accounts: [] };
		planner.calcData = [{
			counter: 0,
			newDate: '01/01/2025',
			failedMsg: '',
			accounts: [],
			loans: [],
			properties: [],
			messages: [],
			total: 0,
			total_balance: 0,
			total_equity: 0,
			total_debt: 0,
			total_value: 0,
			total_save: 0,
			gain_month: 0,
			balance_growth: 0,
			total_repayment_month: 0,
		}];

		planner.showCalc(true);

		expect(localStorage.getItem('results_html')).toContain('Monthly financial results');
		expect(togglePaneResults).toHaveBeenCalledOnce();
		expect(warn).toHaveBeenCalledWith('Could not store structured calculation results; JSON export is unavailable.', expect.any(DOMException));
		main.remove();
		localStorage.clear();
		vi.restoreAllMocks();
	});

	it('calculates monthly account growth beyond that month\'s contributions', () => {
		const planner = new PlannerForm({});
		planner.calcData = [
			{ total_balance: 1000, monthly_contribution: 0 },
			{ total_balance: 1110, monthly_contribution: 100 },
		];
		const data = { total_balance: 1235, monthly_contribution: 100 };

		planner.calculateBalanceGrowth(data);

		expect(data.balance_growth).toBe(25);
	});

	it('reports no growth for the initial balance frame', () => {
		const planner = new PlannerForm({});
		planner.calcData = [];
		const data = { total_balance: 1000, monthly_contribution: 0 };

		planner.calculateBalanceGrowth(data);

		expect(data.balance_growth).toBe(0);
	});

	it('escapes account names before adding them to the results HTML', () => {
		const planner = new PlannerForm({});
		planner.state = { accounts: [1], loans: [], properties: [] };
		planner.newData = { accounts: [{ num: '1', account_name: '<script>alert(1)</script>' }] };
		planner.calcData = [];

		const table = planner.createTable();

		expect(table).toContain('&lt;script&gt;alert(1)&lt;/script&gt; Balance');
		expect(table).not.toContain('<script>alert(1)</script>');
	});

	it('reports a remortgage against a settled mortgage without throwing', () => {
		const planner = new PlannerForm({});
		const data = { all_messages: [], messages: [], failedMsg: '', newDate: '01/01/2027' };
		const event = { event_desc: 'Home', event_date: '2027-01-01' };

		expect(() =>
			planner.eventProcessConfig.remortgage.process(
				data,
				event,
				0,
				0,
				null,
				null,
				{ enabled: true, loan_amount: 0 },
			),
		).not.toThrow();
		expect(data.failedMsg).toBe('Mortgage already settled Home');
	});
});
