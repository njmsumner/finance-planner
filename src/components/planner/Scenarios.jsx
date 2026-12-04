import React from 'react';
import { Utils } from '../../utils/utils.js';
import { PlannerUtils } from '../../utils/planner-utils.js';
import { DateUtils } from '../../utils/date-utils.js';
import { clearSavedPlans } from '../../utils/storage.js';
import classes from './Planner.module.css';

class Scenarios extends React.Component {
	constructor(props) {
		super(props);
		this.state = {
			plans: [],
			sortOrder: 'scenario_name',
		};
	}

	componentDidMount() {
		// set sort order
		let sortOrder = this.state.sortOrder;
		if (localStorage.getItem('sortOrder')) {
			sortOrder = localStorage.getItem('sortOrder');
			this.setState({ sortOrder: sortOrder });
		}

		// load plans from storage
		this.loadPlansFromCfg(sortOrder);
	}

	componentDidUpdate(prevProps, prevState) {
		if (prevState !== this.state) {
			// save to storage
			localStorage.setItem('sortOrder', this.state.sortOrder);

			const total_used = PlannerUtils().getStorageUsage();

			const statusTxt = this.state.plans.length + ' plans, ' + Utils().formatBytes(total_used) + ' used';
			PlannerUtils().setStatusText(statusTxt);
		}
	}

	// change sort order
	sortHandler = (e) => {
		this.loadPlansFromCfg(e.target.value);
		this.setState({ sortOrder: e.target.value });
	};

	loadPlansFromCfg = (sortBy) => {
		// load user active plan name
		let safe_name = '';
		if (localStorage.getItem('user')) {
			const user = JSON.parse(localStorage.getItem('user'));
			safe_name = user.safe_name;
		}

		// load plans
		let objs = [];
		const items = { ...localStorage };

		for (const key in items) {
			if (key.startsWith('cfg_')) {
				const obj = JSON.parse(items[key]);
				const i = objs.length;
				objs[i] = this.loadPlanFromCfg(obj, i, safe_name);
			}
		}

		if (sortBy === 'scenario_name') {
			objs = Utils().sortObjectsByKey(objs, 'user.scenario_name', 'alpha');
		} else if (sortBy === 'startdate') {
			objs = Utils().sortObjectsByKey(objs, 'user.startdate', 'date');
		} else if (sortBy === 'final_total') {
			objs = Utils().sortObjectsByKey(objs, 'result_data.final_total', 'numeric-desc');
		} else if (sortBy === 'gain_total') {
			objs = Utils().sortObjectsByKey(objs, 'result_data.gain_total', 'numeric-desc');
		} else if (sortBy === 'gain_month') {
			objs = Utils().sortObjectsByKey(objs, 'result_data.gain_month', 'numeric-desc');
		}

		this.setState({ plans: objs });
	};

	loadPlanFromCfg = (obj, i, safe_name) => {
		obj.key = i;

		// get active plan
		const isActive = safe_name === obj.user.safe_name;
		obj.activeClass = isActive ? 'active' : '';
		obj.active = isActive;

		obj.account_names = PlannerUtils().createNamesDesc(obj, obj.user.accounts, 'account', 'accounts', 'account_name');
		obj.loan_names = PlannerUtils().createNamesDesc(obj, obj.user.loans, 'loan', 'loans', 'loan_name');
		obj.property_names = PlannerUtils().createNamesDesc(obj, obj.user.properties, 'property', 'properties', 'property_name');

		const names_ary = [];
		if (obj.account_names.length > 0) names_ary.push(obj.account_names);
		if (obj.loan_names.length > 0) names_ary.push(obj.loan_names);
		if (obj.property_names.length > 0) names_ary.push(obj.property_names);
		obj.names = names_ary.join(', ');

		return obj;
	};

	import = (e) => {
		window.location.href = '/finance-planner/import';
	};

	exportAll = (e) => {
		let items = { ...localStorage };
		let plans = [];
		for (const key in items) {
			if (key.startsWith('cfg_')) {
				const obj = JSON.parse(items[key]);
				plans.push(obj);
			}
		}

		const json = JSON.stringify(plans, null, 2);
		Utils().triggerDownload('application/json', json, 'plans.json');
	};

	removeAll = () => {
		if (!window.confirm('Delete All Plans?')) return;

		clearSavedPlans();
		this.setState({ plans: [] });
	};

	removePlan = (e) => {
		const key = e.target.dataset.id;

		const objs = [];
		let scenario_name = '';
		for (const i in this.state.plans) {
			const obj = this.state.plans[i];
			if (obj.user.safe_name === key) {
				scenario_name = obj.user.scenario_name;
			} else {
				objs[objs.length] = obj;
			}
		}

		if (!window.confirm('Delete Plan: ' + scenario_name + '?')) return;

		this.setState({ plans: objs });

		localStorage.removeItem('cfg_' + key);

		if (this.state.plans.length === 0) {
			PlannerUtils().cleanStorage();
		}
	};

	findPlan = (key) => {
		for (const i in this.state.plans) {
			const obj = this.state.plans[i];
			if (obj.user.safe_name === key) {
				return obj;
			}
		}
	};

	newPlan = (e) => {
		PlannerUtils().cleanStorage();
		document.getElementById('menu_planner').click();
	};

	loadPlan = (e) => {
		let elem = e.target;
		if (typeof elem === 'undefined') return;

		if (elem.tagName === 'BUTTON') {
			if (elem.dataset.action === 'del') {
				return;
			}
		}
		let id = elem.dataset.id;

		if (typeof id === 'undefined') {
			elem = elem.parentElement;
			id = elem.dataset.id;
		}

		if (typeof id !== 'undefined') {
			this.loadPlanKey(id);
		}
	};

	loadPlanKey = (key) => {
		const item = this.findPlan(key);
		if (!item) {
			console.warn('Could not find item: ' + key);
			return;
		}
		const config_name = item.user.safe_name;

		PlannerUtils().cleanStorage();
		const jsonData = JSON.parse(localStorage.getItem('cfg_' + config_name));
		if (!localStorage.getItem('cfg_' + config_name)) {
			console.warn('Could not find cfg: ' + config_name);
			return;
		}

		PlannerUtils().saveConfigItem(jsonData, jsonData.user.accounts, 'account');
		PlannerUtils().saveConfigItem(jsonData, jsonData.user.properties, 'property');
		PlannerUtils().saveConfigItem(jsonData, jsonData.user.loans, 'loan');
		PlannerUtils().saveConfigItem(jsonData, jsonData.user.events, 'event');

		const advdata = {};
		advdata.scenario_name = jsonData.user.scenario_name;
		advdata.events = jsonData.user.events;
		localStorage.setItem('advanced', JSON.stringify(advdata));
		localStorage.setItem('user', JSON.stringify(jsonData.user));

		document.getElementById('menu_planner').click();
	};

	render() {
		let columns = [];
		this.state.plans.forEach((item, idx) => {
			const idxKey = 'item' + idx;
			const idxClr = 'clr' + idx;

			columns.push(
				<div
					className={`panelitem wide highlight ${item.activeClass}`}
					key={idxKey}
					data-id={item.user.safe_name}
					id={item.user.safe_name}
					onClick={this.loadPlan}
				>
					<div className={classes.actions}>
						<button className="hide" type="button" data-action="edit" data-id={item.safe_name}>
							{' '}
							Edit{' '}
						</button>
						<button type="button" data-action="del" data-id={item.user.safe_name} onClick={this.removePlan}>
							{' '}
							X{' '}
						</button>
					</div>
					<h3>{item.user.scenario_name}</h3>
					<p>
						{item.user.startdate} to {DateUtils().formatDateFromString(item.result_data.data_end.newDate)}, {item.result_data.months} months
						<br />
						{item.names}, {item.user.events.length} events
					</p>
					<p>
						Final Total: {PlannerUtils().currency}
						{Utils().formatNumber(item.result_data.final_total)}
						<br />
						Total Gain: {PlannerUtils().currency}
						{Utils().formatNumber(item.result_data.gain_total)}
						<br />
						Avg Gain/Month: {PlannerUtils().currency}
						{Utils().formatNumber(item.result_data.gain_month)}
						<br />
						Final Gain/Month: {PlannerUtils().currency}
						{Utils().formatNumber(item.result_data.data_end.gain_month)}
					</p>
					<p> {item.user.description}</p>
					{typeof item.result_data.failedMsg !== 'undefined' && item.result_data.failedMsg !== '' && (
						<div className="error_message_container">
							<div className="error_message">{item.result_data.failedMsg}</div>
						</div>
					)}
					<div className="clearfix" />
				</div>
			);

			// force wrap to next row every 3 columns
			if ((idx + 1) % 3 === 0) {
				columns.push(<div key={idxClr} className="clearfix"></div>);
			}
		});

		return (
			<div>
				<form className={classes.form}>
					<div className="panelWide">
						<div className="panelitem search">
							<label>
								Sort:{' '}
								<select onChange={this.sortHandler} value={this.state.sortOrder}>
									<option value="scenario_name"> Plan Name </option>
									<option value="startdate"> Start Date </option>
									<option value="final_total"> Final Total </option>
									<option value="gain_total"> Total Gain </option>
									<option value="gain_month"> Gain/Month </option>
								</select>
							</label>
						</div>
					</div>
				</form>

				<div className="panelWide">
					<div>{columns}</div>

					{this.state.plans.length === 0 && <div className={classes.article}>There are no saved plans</div>}

					<div className="clearfix"></div>
					<div className="spacer_50"></div>
					<div className={classes.actions}>
						<button type="button" onClick={this.newPlan}>
							New
						</button>
						<button type="button" onClick={this.exportAll}>
							Export
						</button>
						<button type="button" onClick={this.import}>
							Import
						</button>
						<button type="button" onClick={this.removeAll}>
							Clear
						</button>
					</div>
					<div className="clearfix"></div>
				</div>
			</div>
		);
	}
}

export default Scenarios;
