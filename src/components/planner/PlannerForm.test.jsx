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
});
