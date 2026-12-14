import { describe, expect, it } from 'vitest';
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

	it("calculates monthly account growth beyond that month's contributions", () => {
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
