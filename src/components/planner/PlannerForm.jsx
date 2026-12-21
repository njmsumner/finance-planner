import React from 'react';

import { DateUtils } from '../../utils/date-utils.js';
import { PlannerUtils } from '../../utils/planner-utils.js';
import { PopupUtils } from '../../utils/popup-utils.js';
import { createResultsExport } from '../../utils/results-export.js';
import { Utils } from '../../utils/utils.js';
import Card from '../ui/Card';
import DataValue from '../ui/DataValue';
import Account from './Account';
import Loan from './Loan';
import classes from './Planner.module.css';
import Property from './Property';

const LAST_ACCOUNT_ERROR = 'At least one account is needed to continue';
const ACCOUNT_IN_USE_ERROR = (count) => `Account is used by ${count} events`;

const DEFAULT_PLAN_ENTITIES = {
	account1: {
		account_name: 'Current Account',
		balance: '0',
		save_rate: '0',
		interest_rate: '0',
	},
	account2: {
		account_name: 'Savings Account',
		balance: '0',
		save_rate: '0',
		interest_rate: '0',
	},
	loan1: {
		loan_name: 'Loan',
		account_from: '1',
		monthly_payment: '0',
		num_months: '0',
		loan_amount: '0',
	},
	property1: {
		enabled: true,
		property_name: 'Property',
		property_value: '0',
		loan_amount: '0',
		monthly_payment: '0',
		interest_rate: '0',
		appreciation_rate: '0',
		monthly_overpayment: 0,
		cost: 0,
	},
};

function transferCash(event_transfer_type, accTo, acc, amt) {
	if (event_transfer_type === 'keep') {
		accTo.balance += acc.balance - amt;
		acc.balance = amt;
	} else {
		accTo.balance += amt;
		acc.balance -= amt;
	}
}

function escapeHtml(value) {
	return value.replace(/[&<>"']/g, (character) => {
		const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
		return entities[character];
	});
}

class PlannerForm extends React.Component {
	eventData = [];
	defaultState = {};
	calcData = [];
	newData = {};
	max_months = 0;
	max_years = 0;
	total_months = 0;
	properties_to_buy;
	loaded = false;

	fieldNames = {
		newDate: 'Date',
		counter: 'Month',
		messages: 'Events',
		total_save: 'Total Save',
		balance_growth: 'Balance Growth',
		total_balance: 'Total Balance',
		total_debt: 'Total Debt',
		total: 'Total',
		gain_month: 'Avg Gain',
		gain_final: 'Final Gain',
	};

	eventProcessConfig = {
		target_total_balance: {
			process: (data, event, total_balance, amt, _accTo, _accFrom, propObj) => {
				if (!Number.isFinite(amt) || amt <= 0) {
					this.addMessage(data, 'error', 'Target Total Balance amount must be greater than 0', event.event_date);
					return false;
				}
				const hasError = total_balance <= amt;
				const statusImg = hasError ? 'error' : 'info';
				this.addMessage(data, statusImg, PlannerUtils().getEventName(event), event.event_date);
				return false; // Prevent further processing
			},
		},
		target_total: {
			process: (data, event, total, amt, _accTo, _accFrom, propObj) => {
				if (!Number.isFinite(amt) || amt <= 0) {
					this.addMessage(data, 'error', 'Target Total amount must be greater than 0', event.event_date);
					return false;
				}
				const hasError = total <= amt;
				const statusImg = hasError ? 'error' : 'info';
				this.addMessage(data, statusImg, PlannerUtils().getEventName(event), event.event_date);
				return false; // Prevent further processing
			},
		},
		target_property_own: {
			process: (data, event, _total_balance, _amt, accTo, accFrom, propObj) => {
				const hasError = propObj.loan_amount > 0;
				const statusImg = hasError ? 'error' : 'info';
				this.addMessage(data, statusImg, event.event_type_name + ' ' + propObj.property_name, event.event_date);
				return false; // Prevent further processing
			},
		},
		cash_payment: {
			process: (_data, _event, total_balance, amt, accTo, accFrom, propObj) => {
				if (accFrom) {
					accFrom.balance -= amt;
				}
			},
		},
		cash_receipt: {
			process: (_data, _event, total_balance, amt, accTo, accFrom, propObj) => {
				if (accTo) {
					accTo.balance += amt;
				}
			},
		},
		cash_transfer: {
			process: (data, event, _total_balance, amt, accTo, accFrom) => {
				const accIdTo = event.event_account_to;
				const accIdFrom = event.event_account_from;

				if (accIdFrom === 'All') {
					for (let i in data.accounts) {
						const acc = data.accounts[i];
						if (Number.parseInt(acc.num) !== Number.parseInt(accIdTo)) {
							transferCash(event.event_transfer_type, accTo, acc, amt);
						}
					}
				} else {
					transferCash(event.event_transfer_type, accTo, accFrom, amt);
				}
			},
		},
		// Add other event types here...
		change_save_rate: {
			process: (_data, _event, total_balance, amt, accTo, accFrom, propObj) => {
				if (accTo) {
					accTo.save_rate += amt;
				}
			},
		},
		start_payment_plan: {
			process: (_data, _event, total_balance, amt, accTo, accFrom, propObj) => {
				if (accFrom) {
					accFrom.save_rate -= amt;
				}
			},
		},
		stop_payment_plan: {
			process: (_data, _event, total_balance, amt, accTo, accFrom, propObj) => {
				if (accFrom) {
					accFrom.save_rate += amt;
				}
			},
		},
		remortgage: {
			process: (data, event, _total_balance, _amt, accTo, accFrom, propObj) => {
				if (!propObj.enabled) {
					this.addMessage(data, 'error', 'Property not yet purchased ' + event.event_desc);
				} else if (propObj.loan_amount <= 0) {
					this.addMessage(data, 'error', 'Mortgage already settled ' + event.event_desc);
				} else {
					const prev_monthly_payment = propObj.monthly_payment;

					// pmt
					let monthly_payment = Number.parseInt(
						Utils().PMT(event.event_interest / 1200, 12 * Number.parseInt(event.num_years), Number.parseInt(propObj.loan_amount), 0, 0)
					);
					propObj.monthly_payment = monthly_payment;

					propObj.interest_rate = event.event_interest;
					accTo.save_rate += prev_monthly_payment - propObj.monthly_payment;
				}
			},
		},
		overpayment: {
			process: (data, event, _total_balance, amt, _accTo, accFrom, propObj) => {
				if (!propObj.enabled) {
					this.addMessage(data, 'error', 'Property not yet purchased ' + event.event_desc);
				} else if (propObj.loan_amount <= 0) {
					this.addMessage(data, 'error', 'Mortgage already settled ' + event.event_desc);
				} else if (propObj.loan_amount < amt) {
					this.addMessage(data, 'error', 'Overpayment exceeds loan amount ' + event.event_desc);
				} else {
					accFrom.balance -= amt;
					propObj.loan_amount -= amt;
				}
			},
		},
		overpayment_plan: {
			process: (data, event, _total_balance, amt, _accTo, accFrom, propObj) => {
				if (!propObj.enabled) {
					this.addMessage(data, 'error', 'Property not yet purchased ' + event.event_desc);
				} else if (propObj.loan_amount <= 0) {
					this.addMessage(data, 'error', 'Mortgage already settled ' + event.event_desc);
				} else if (propObj.loan_amount < amt) {
					this.addMessage(data, 'error', 'Overpayment exceeds loan amount ' + event.event_desc);
				} else {
					const prev_monthly_overpayment = propObj.monthly_overpayment || 0;

					accFrom.save_rate -= amt - prev_monthly_overpayment;
					propObj.monthly_overpayment = amt;
				}
			},
		},
		settle_mortgage: {
			process: (data, event, _total_balance, _amt, accTo, accFrom, propObj) => {
				if (!propObj.enabled) {
					this.addMessage(data, 'error', 'Property not yet purchased ' + event.event_desc);
				} else if (propObj.loan_amount <= 0) {
					this.addMessage(data, 'error', 'Mortgage already settled ' + event.event_desc);
				} else {
					this.endMortgage(accFrom, propObj);
				}
			},
		},
		revalue_property: {
			process: (data, event, _total_balance, amt, _accTo, accFrom, propObj) => {
				if (!propObj.enabled) {
					this.addMessage(data, 'error', 'Property not yet purchased ' + event.event_desc);
				} else {
					const prev_value = propObj.property_value;
					propObj.property_value = amt;
					propObj.value_increase = propObj.property_value - prev_value;

					if (propObj.loan_amount > 0) {
						propObj.equity = propObj.property_value - propObj.loan_amount;
					} else {
						propObj.equity = propObj.property_value;
					}
				}
			},
		},
		sell_property: {
			process: (data, event, _total_balance, _amt, accTo, accFrom, propObj) => {
				if (!propObj.enabled) {
					this.addMessage(data, 'error', 'Property not yet purchased ' + event.event_desc);
				} else if (propObj.property_value <= 0) {
					this.addMessage(data, 'error', 'Property already sold ' + event.event_desc);
				} else {
					const sale_price = Number.parseInt(event.event_amount);
					accTo.balance += sale_price;
					propObj.property_value = 0;
					propObj.value_increase = 0;
					propObj.loan_amount = 0;
					propObj.monthly_payment = 0;
					propObj.interest_rate = 0;
					propObj.interest_month = 0;
					propObj.repayment_month = 0;
					propObj.equity = 0;

					// stop letting
					accTo.save_rate -= propObj.rent_value;
					propObj.rent_value = 0;

					this.endMortgage(accFrom, propObj);
				}
			},
		},
		let_property: {
			process: (data, event, _total_balance, amt, accTo, _accFrom, propObj) => {
				if (!propObj.enabled) {
					this.addMessage(data, 'error', 'Property not yet purchased ' + event.event_desc);
				} else if (propObj.property_value <= 0) {
					this.addMessage(data, 'error', 'Property not owned ' + event.event_desc);
				} else if (amt === 0) {
					this.addMessage(data, 'error', 'Rent value not set ' + event.event_desc);
				} else if (propObj.rent_value) {
					this.addMessage(data, 'error', 'Property already let ' + event.event_desc);
				} else {
					propObj.rent_value = amt;
					accTo.save_rate += amt;
				}
			},
		},
		let_property_stop: {
			process: (data, event, _total_balance, _amt, accTo, accFrom, propObj) => {
				if (!propObj.enabled) {
					this.addMessage(data, 'error', 'Property not yet purchased ' + event.event_desc);
				} else if (propObj.property_value <= 0) {
					this.addMessage(data, 'error', 'Property not owned ' + event.event_desc);
				} else {
					propObj.rent_value = 0;
					accTo.save_rate -= propObj.rent_value;
				}
			},
		},
		buy_property: {
			process: (data, event, _total_balance, amt, _accTo, accFrom, propObj) => {
				if (propObj.enabled) {
					this.addMessage(data, 'error', 'Property already purchased ' + event.event_desc);
				} else if (accFrom.balance < amt) {
					this.addMessage(data, 'error', 'Not enough funds to buy property ' + event.event_desc);
				} else {
					// prop details were cleared to show 0 value in results
					const propId = event.event_property;
					const propObjToBuy = this.properties_to_buy[propId - 1];
					if (propObjToBuy) {
						propObj = { ...propObj, ...propObjToBuy };
						propObj.enabled = true;
						data.properties[propId - 1] = propObj;

						accFrom.balance -= propObj.property_value - propObj.loan_amount;
						accFrom.save_rate -= propObj.monthly_payment;
					}
				}
			},
		},
	};
	constructor(props) {
		super(props);

		this.onChangeStored = this.onChangeStored.bind(this);

		this.defaultState = {
			startdate: DateUtils().getNextMonth(),
			max_months: 12,
			max_years: 5,
			accounts: [1],
			loans: [],
			properties: [],
			events: [],
			scenario_name: '',
			safe_name: '',
			description: '',
			accountError: '',
			step: 'step1',
		};

		this.state = { ...this.defaultState, accounts: [] };
	}

	// React Life Cycle
	componentDidMount() {
		if (localStorage.getItem('user')) {
			const userData = JSON.parse(localStorage.getItem('user'));
			if (!userData.accounts) userData.accounts = [];
			if (!userData.properties) userData.properties = [];
			if (!userData.events) userData.events = [];
			userData.step = 'step1';

			this.setState({ ...userData });
		} else {
			this.initializeDefaultPlan();
		}

		// load event data
		const sorted = this.resetEventData();
		this.setState({ events: sorted });

		this.props.setModified(null);

		this.useTimerForStats();

		Utils().enableEditDateFields();
	}

	componentDidUpdate = (_prevProps, prevState) => {
		if (prevState !== this.state) {
			const user = { ...this.state };
			delete user.accountError;
			user.total_months = this.total_months;
			localStorage.setItem('user', JSON.stringify(user));

			this.loaded = true;
			if (this.state.step === 'step2') {
				if (this.state.scenario_name === prevState.scenario_name) {
					this.updateStats('componentDidUpdate');
				} else {
					this.updateBtns();
				}
			}
		}
	};

	setDefState = () => {
		this.setState({ ...this.defaultState });
	};

	initializeDefaultPlan = () => {
		Object.entries(DEFAULT_PLAN_ENTITIES).forEach(([key, value]) => {
			localStorage.setItem(key, JSON.stringify(value));
		});

		this.setState({
			...this.defaultState,
			accounts: [1, 2],
			loans: [1],
			properties: [1],
			scenario_name: 'Default Plan',
			safe_name: 'DefaultPlan',
			description: 'Starter plan. Enter your own balances and financial details.',
		});
	};

	useTimerForStats = (resetAccounts) => {
		const timerForStats = setTimeout(() => {
			this.loaded = true;
			if (resetAccounts) {
				this.addAccount();
			} else {
				this.updateStats('useTimerForStats');
			}
		}, 50);
		return () => clearTimeout(timerForStats);
	};

	// Form Events

	onChangeStored(e) {
		this.setState({ [e.target.dataset.id]: e.target.value });

		if (e.target.dataset.id === 'scenario_name') {
			this.setSafeName(e.target.value);
		}
	}

	submitHandler = (e) => {
		e.preventDefault();

		const action = e.nativeEvent.submitter.dataset.action;
		if (action === 'results' || action === 'calculate') {
			const showResults = action === 'results';
			this.startCalc(false, showResults);
		} else if (action === 'advanced') {
			this.props.togglePaneAdvanced();
		} else if (action === 'step1') {
			this.gotoStep1();
		} else if (action === 'step2') {
			this.gotoStep2();
		} else {
			console.log(action);
		}
	};

	formChangeHandler = (e) => {
		if (this.state.step === 'step1') {
			if (e.target.dataset.id !== 'scenario_name') {
				this.useTimerForStats();
			}
		}

		PlannerUtils().deleteStorageItem('data_start');
		PlannerUtils().deleteStorageItem('data_end');
		PlannerUtils().deleteStorageItem('results_html');
		PlannerUtils().deleteStorageItem('results_json');
		this.props.setModified(true);
	};

	updateBtns() {
		// which btns are enabled?
		const account1 = this.state.accounts.length > 0;
		const name = this.state.scenario_name !== '';
		const btns = document.querySelectorAll('button[data-requires]');
		btns.forEach(function (elem) {
			const requires = elem.dataset.requires;
			if (requires === 'account1') {
				elem.disabled = !account1;
			} else if (requires === 'name') {
				elem.disabled = !name;
			}
		});
	}

	updateStats(_trigger) {
		// clr the input fields
		const elems = document.querySelectorAll('input[data-type="info"]');
		elems.forEach(function (elem) {
			elem.value = '';
		});

		this.updateBtns();

		// remove any warnings
		PlannerUtils().clearWarnings();

		const summary = this.state.step === 'step1';
		this.startCalc(summary);
	}

	gotoStep1 = () => {
		this.setState({ step: 'step1' });

		this.resetEventData();
		this.props.setModified(null);

		this.useTimerForStats();
	};

	gotoStep2 = () => {
		this.setState({ step: 'step2' });

		this.resetEventData();
	};

	openPopup = (e) => {
		PopupUtils().openPopup(e.target.dataset.help);
	};

	newScenario = () => {
		PlannerUtils().cleanStorage();

		this.setDefState();
		this.setState({ step: 'step0', accounts: [] });
		this.gotoStep1();
		this.useTimerForStats(true);
	};

	setSafeName = (name) => {
		const safe_name = name.replace(/\W/g, '');
		this.setState({ safe_name: safe_name });
	};

	addAccount = () => {
		// State change will cause component re-render
		this.addItem('accounts');
	};

	removeAccount = (e) => {
		const key = e.target.dataset.id;

		if (this.state.accounts.length === 1) {
			this.setState({ accountError: LAST_ACCOUNT_ERROR });
			return;
		}

		const count = this.isAccountUsedByEvents(key);
		if (count > 0) {
			this.setState({ accountError: ACCOUNT_IN_USE_ERROR(count) });
			return;
		}

		this.setState({ accountError: '' });
		this.removeItem('accounts', 'account', key);
	};

	isAccountUsedByEvents = (key) => {
		let count = 0;

		for (const event of this.eventData.values()) {
			const account_id = PlannerUtils().getAffected(event, 'account');
			if (Number.parseInt(account_id) === Number.parseInt(key)) {
				count++;
			}
		}

		return count;
	};

	addLoan = () => {
		// State change will cause component re-render
		this.addItem('loans');
	};

	removeLoan = (e) => {
		const key = e.target.dataset.id;
		this.removeItem('loans', 'loan', key);
	};

	addProperty = () => {
		// State change will cause component re-render
		this.addItem('properties');
	};

	removeProperty = (e) => {
		const key = e.target.dataset.id;
		this.removeItem('properties', 'property', key);
	};

	addItem = (itemsList) => {
		// State change will cause component re-render
		this.setState(
			(prevState) => {
				const items = [...prevState[itemsList]];
				const new_key = items.length ? 1 + Math.max(...items) : 1;
				items.push(new_key);
				return { [itemsList]: items };
			},
			() => {
				this.props.setModified(true);
				this.useTimerForStats();
			}
		);
	};

	removeItem = (itemsList, itemType, key) => {
		if (!window.confirm('Delete ' + Utils().toTitleCase(itemType) + '?')) return;

		// delete stored
		PlannerUtils().deleteStorageItem(itemType + key);

		// remove from array
		this.setState(
			(prevState) => {
				let items = prevState[itemsList];
				items = Utils().removeNumericKey(items, key);
				return { [itemsList]: items };
			},
			() => {
				this.props.setModified(true);
				this.useTimerForStats();
			}
		);
	};

	addAllVals = (ary, key) => {
		let sum = 0;
		for (let i in ary) {
			const val = Number.parseInt(ary[i][key]);
			sum += val;
		}
		return sum;
	};

	resetEventData = () => {
		this.eventData = PlannerUtils().loadEventData(true);

		if (this.newData.accounts) {
			for (let event of this.eventData.values()) {
				PlannerUtils().getEventWithDesc(event, this.newData.accounts, this.newData.properties, 'num');
			}
		}

		let sorted = this.eventData.map(({ event_num }) => event_num);
		return sorted;
	};

	getPanelData = (vals, name) => {
		const panelData = [];

		for (const value of vals) {
			const panel = document.querySelector('#form1 div[data-id=' + name + value + ']');
			panelData.push(this.getPanelInputs(panel));
		}

		return panelData;
	};

	getPanelInputs = (panel) => {
		const tmpData = {};
		if (!panel) return tmpData;

		const dataId = panel.dataset.id;
		const itemType = dataId.replace(/[^a-z]/g, '');
		let num = dataId.replace(/[^0-9-.]/g, '');
		tmpData.num = num;
		tmpData.type = itemType;

		const elems = panel.querySelectorAll('input[data-id], select[data-id]');
		for (let i = 0, len = elems.length; i < len; i++) {
			const elem = elems[i];
			tmpData[elem.dataset.id] = this.getInputValue(elem);
		}

		return tmpData;
	};

	getInputValue = (el) => {
		let val = el.value;

		if (el.type === 'checkbox') {
			val = el.checked;
		}

		const datatype = el.dataset.type;
		switch (datatype) {
			case 'currency':
				if (val !== '') {
					val = Number.parseInt(val.replaceAll(",", ''));
				}
				break;
			case 'percent':
				if (val !== '') {
					val = Number.parseFloat(val);
				}
				break;
			default:
				break;
		}

		return val;
	};

	getCalcDataFromForm = () => {
		let newData = { counter: -1 };
		newData.accounts = this.getPanelData(this.state.accounts.values(), 'account');
		newData.loans = this.getPanelData(this.state.loans.values(), 'loan');
		newData.properties = this.getPanelData(this.state.properties.values(), 'property');
		newData.failedMsg = '';
		newData.all_messages = [];
		newData.yearly_messages = [];
		newData.minBalance = 0;

		this.properties_to_buy = { ...newData.properties };

		this.newData = { ...newData };
		return { ...newData };
	};

	startCalc = (summary, showResults) => {
		if (!this.loaded) return;

		let data;
		if (this.state.step === 'step1') {
			data = this.getCalcDataFromForm();
			data.user = { startdate: '2020-01-01' };

			PlannerUtils().setDataValEx('total_accounts', this.state.accounts.length);
			PlannerUtils().setDataValEx('total_loans', this.state.loans.length);
			PlannerUtils().setDataValEx('total_properties', this.state.properties.length);
		} else {
			data = { ...this.newData };
			this.resetEventData();

			const panelMain = document.querySelector('#form1 div[data-id=main]');
			data.user = this.getPanelInputs(panelMain);

			this.max_months = data.user.max_months ? Number.parseInt(data.user.max_months) : 0;
			this.max_years = data.user.max_years ? Number.parseInt(data.user.max_years) : 0;
			this.total_months = Math.max(this.max_months, this.max_years * 12);

			if (this.state.step === 'step2') {
				PlannerUtils().setDataValEx('total_months', this.total_months);
				PlannerUtils().setDataValEx('enddate', DateUtils().monthsFromDate(data.user.startdate, this.total_months));
			}

			this.max_months += 1;
			this.max_years += 1;
		}

		const total_months = summary ? 0 : this.total_months;
		this.calcData = [];
		for (let months = 0; months < total_months + 1; months++) {
			data = this.processCalc(data);
		}
		if (summary) return;

		this.showCalc(showResults);
	};

	// --- processCalc helpers ---

	initCalcFrame = (dataIn) => {
		let data = structuredClone(dataIn);
		data.counter++;
		data.messages = [];

		const counter = data.counter;
		data.newDate = DateUtils().monthsFromDate(data.user.startdate, counter);

		return { data, counter };
	};

	applyEventsIfLoaded = (data) => {
		if (this.loaded) {
			// Note this is also done later
			data.total_balance = this.addAllVals(data.accounts, 'balance');
			for (const event of this.eventData.values()) {
				data = this.processEvent(data, event);
			}
		}
		return data;
	};

	accrueAccountsMonthly = (data, counter) => {
		data.monthly_contribution = 0;
		for (let i in data.accounts) {
			const accObj = data.accounts[i];
			if (counter > 0) {
				data.monthly_contribution += accObj.save_rate;
				accObj.balance += accObj.save_rate;
				const increase = Utils().monthlyIncrease(accObj.balance, accObj.interest_rate);
				accObj.balance += increase;
			}
		}
		return data;
	};

	calculateBalanceGrowth = (data) => {
		const previousBalance = this.calcData.at(-1)?.total_balance ?? data.total_balance;
		data.balance_growth = data.total_balance - previousBalance - (data.monthly_contribution || 0);
		return data;
	};

	resetRunningTotals = (data) => {
		const prevTotal = data.total;
		data.total_balance = 0;
		data.total_save = 0;
		data.total_debt = 0;
		data.total_value = 0;
		data.total_equity = 0;
		data.total_repayment_month = 0;
		data.total = 0;
		data.gain_month = 0;
		return prevTotal;
	};

	processAllLoans = (data, counter) => {
		for (let m in data.loans) {
			data = this.processLoan(data, counter, m);
		}
		return data;
	};

	processAllProperties = (data, counter) => {
		for (let j in data.properties) {
			data = this.processProperty(data, counter, j);
		}
		return data;
	};

	recomputeAggregateTotals = (data) => {
		data.total_balance = this.addAllVals(data.accounts, 'balance');
		data.total_save = this.addAllVals(data.accounts, 'save_rate');
		data.total_debt = this.addAllVals(data.loans, 'loan_amount');
		data.total = data.total_balance + data.total_equity - data.total_debt;
		return data;
	};

	updateGainsAndMinBalance = (data, prevTotal) => {
		if (prevTotal === undefined) {
			data.gain_month = data.total_save + data.total_repayment_month;
		} else {
			data.gain_month = data.total - prevTotal;
		}
		data.minBalance = data.minBalance === 0 ? data.total_balance : Math.min(data.minBalance, data.total_balance);
	};

	runInfoChecks = (data) => {
		if (this.loaded) {
			this.checkBalances(data);

			for (let n in data.properties) {
				const propObj = data.properties[n];
				if (propObj.loan_amount > 0 && propObj.loan_amount <= data.total_balance) {
					if (propObj.enabled) {
						const property_name = PlannerUtils().getItemName(propObj);
						this.addMessage(data, 'info', 'Could Settle Mortgage ' + property_name);
					}
				}
			}
		}
		return data;
	};

	handleFirstMonthSideEffects = (data, counter) => {
		if (counter === 0) {
			if (this.state.step === 'step1') {
				PlannerUtils().setDataVal(data, 'total_balance');
				PlannerUtils().setDataVal(data, 'total_save');
				PlannerUtils().setDataVal(data, 'total_debt');
				PlannerUtils().setDataVal(data, 'total_value');
				PlannerUtils().setDataVal(data, 'total_equity');
			}
			const start_total = data.total;
			PlannerUtils().setDataValEx('start_total', Utils().formatNumber(start_total));
		}
	};

	snapshotCalcFrame = (data, counter) => {
		this.calcData[counter] = structuredClone(data);
	};

	processCalc = (dataIn) => {
		const { data: startData, counter } = this.initCalcFrame(dataIn);
		let data = startData;

		data = this.applyEventsIfLoaded(data);
		data = this.accrueAccountsMonthly(data, counter);

		const prevTotal = this.resetRunningTotals(data);

		data = this.processAllLoans(data, counter);
		data = this.processAllProperties(data, counter);

		data = this.recomputeAggregateTotals(data);
		data = this.calculateBalanceGrowth(data);
		this.updateGainsAndMinBalance(data, prevTotal);

		data = this.runInfoChecks(data);
		this.handleFirstMonthSideEffects(data, counter);

		this.snapshotCalcFrame(data, counter);
		return data;
	};

	processLoan = (dataIn, counter, m) => {
		const data = structuredClone(dataIn);
		const loanObj = data.loans[m];
		const loan_name = PlannerUtils().getItemName(loanObj);

		if (counter > 0) {
			if (loanObj.loan_amount > 0) {
				loanObj.loan_amount -= loanObj.monthly_payment;
			}
		}
		// is loan settled?
		if (loanObj.loan_amount <= 0) {
			if (!loanObj.loan_complete) {
				const account = Utils().findObjectWithKey(data.accounts, 'num', loanObj.account_from);
				if (account) {
					account.balance -= loanObj.loan_amount; // loan_amount is negative here
					account.save_rate += loanObj.monthly_payment;
				} else {
					this.addMessage(data, 'error', 'Could not find account for loan ' + loan_name);
				}

				loanObj.monthly_payment = 0;
				loanObj.loan_amount = 0;

				// info event
				this.addMessage(data, 'info', 'Loan Complete ' + loan_name);

				loanObj.loan_complete = true;
			}
		}

		return data;
	};

	processProperty = (dataIn, counter, m) => {
		let data = structuredClone(dataIn);
		let propObj = data.properties[m];
		if (m === 2) {
			console.log('processProperty', propObj);
		}

		const num = propObj.num;
		const property_name = PlannerUtils().getItemName(propObj);

		if (counter === 0) {
			propObj.rent_value = 0;
		}

		if (propObj.enabled) {
			propObj.value_increase = Number.parseInt(Utils().monthlyIncrease(propObj.property_value, propObj.appreciation_rate));
			propObj = PlannerUtils().getLoanRates(propObj);
			if (counter > 0) {
				// update value
				propObj.property_value += propObj.value_increase;
				propObj.cost = propObj.interest_month - propObj.value_increase - propObj.rent_value;

				// update loan amount
				if (propObj.loan_amount > 0) {
					propObj.loan_amount -= propObj.repayment_month;

					if (propObj.monthly_overpayment > 0) {
						propObj.loan_amount -= propObj.monthly_overpayment;
					}
				}

				// is loan settled?
				if (propObj.loan_amount <= 0) {
					if (propObj.monthly_payment > 0) {
						const account = Utils().getFirstItem(data.accounts);
						if (account) {
							this.endMortgage(account, propObj);
						} else {
							this.addMessage(data, 'error', 'No account associated with property ' + property_name);
						}
					}

					if (!propObj.months_to_0) {
						propObj.months_to_0 = counter;
					}

					// info event
					this.addMessage(data, 'info', 'Mortgage Complete ' + property_name);
				}
			}
		}

		if (!propObj.property_value || !propObj.loan_amount) {
			propObj.ltv = 0;
		} else {
			propObj.ltv = Number.parseInt((100 * parseInt(propObj.loan_amount)) / Number.parseInt(propObj.property_value));
		}

		if (counter === 0) {
			if (this.state.step === 'step1') {
				PlannerUtils().setDataValNew('property' + num, 'interest_month', propObj.interest_month);
				PlannerUtils().setDataValNew('property' + num, 'repayment_month', propObj.repayment_month);
				PlannerUtils().setDataValNew('property' + num, 'ltv', propObj.ltv);
			}

			if (!propObj.enabled) {
				propObj.property_value = 0;
				propObj.value_increase = 0;
				propObj.loan_amount = 0;
				propObj.monthly_payment = 0;
				propObj.interest_rate = 0;
				propObj.interest_month = 0;
				propObj.repayment_month = 0;
				propObj.equity = 0;
				propObj.ltv = 0;
				return data;
			}
		}

		propObj.equity = propObj.property_value - propObj.loan_amount;

		data.total_value += propObj.property_value;
		data.total_equity += propObj.equity;
		data.total_repayment_month += propObj.repayment_month;

		return data;
	};

	processEvent = (dataIn, event) => {
		let data = structuredClone(dataIn);
		const dt_counter = DateUtils().parseDMY(data.newDate);

		if (event.enabled && !event.complete) {
			const dt_event = new Date(event.event_date);
			const diff = DateUtils().daysDiff(dt_counter, dt_event);
			if (diff < 0) {
				const accIdTo = event.event_account_to;
				const accIdFrom = event.event_account_from;
				const propId = event.event_property;

				const accTo = Utils().findObjectWithKey(data.accounts, 'num', accIdTo);
				const accFrom = Utils().findObjectWithKey(data.accounts, 'num', accIdFrom);
				let propObj = Utils().findObjectWithKey(data.properties, 'num', propId);

				const amt = Utils().parseNumber(event.event_amount);
				let showEventMsg = true;

				const config = this.eventProcessConfig[event.event_type];
				if (config) {
					const total_balance = this.addAllVals(data.accounts, 'balance');

					// Call the process function from the config
					const result = config.process(data, event, total_balance, amt, accTo, accFrom, propObj);
					if (result === false) {
						showEventMsg = false; // Prevent showing event message if processed
					}
				}

				if (showEventMsg) {
					console.log('Event: ' + event.event_desc);
					this.addMessage(data, 'event', PlannerUtils().getEventName(event), event.event_date);
				}
				event.complete = true;
			}
		}

		return data;
	};

	endMortgage = (acc, prop) => {
		const accTo = acc;
		const propObj = prop;

		accTo.balance -= propObj.loan_amount; // loan_amount is negative here
		accTo.save_rate += propObj.monthly_payment;
		propObj.loan_amount = 0;
		propObj.monthly_payment = 0;
		propObj.interest_rate = 0;
		propObj.interest_month = 0;
		propObj.repayment_month = 0;

		if (propObj.monthly_overpayment > 0) {
			accTo.save_rate += propObj.monthly_overpayment;
		}
		propObj.monthly_overpayment = 0;
	};

	addMessage = (data, msgType, msg, msgDate) => {
		if (msgDate) {
			const dt = DateUtils().parseYMD(msgDate);
			msgDate = DateUtils().formatDateLocale(dt);
		} else {
			msgDate = data.newDate;
		}

		const message = {
			num: data.all_messages.length,
			msgType: msgType,
			msg: msg,
			msgdate: msgDate,
		};

		if (msgType === 'event' || !data.all_messages.includes(msg)) {
			data.messages.push(message);
			data.all_messages.push(msg);
		}

		if (msgType === 'error') {
			if (data.failedMsg === '') {
				data.failedMsg = msg;
			}
		}
	};

	getAllMessages = () => {
		let all_messages = [];

		for (const element of this.calcData) {
			const data = element;
			all_messages = all_messages.concat(data.messages);
		}

		return all_messages;
	};

	checkBalances = (data) => {
		if (this.loaded) {
			for (let k in data.accounts) {
				const accData = data.accounts[k];
				if (accData.balance < 0) {
					const account_name = PlannerUtils().getItemName(accData);
					this.addMessage(data, 'error', 'Overdrawn ' + account_name);
				}
			}
		}
	};

	showCalc = (showResults) => {
		const data_start = this.calcData[0];
		const data_end = this.calcData.at(-1);

		localStorage.setItem('data_start', JSON.stringify(data_start));
		localStorage.setItem('data_end', JSON.stringify(data_end));

		const failedMsg = data_end.failedMsg;
		const final_total = data_end.total;
		const gain_equity = data_end.total_equity - data_start.total_equity;
		const gain_cash = data_end.total_balance - data_start.total_balance;
		const gain_total = data_end.total - data_start.total;
		const resultsExport = createResultsExport({
			planName: this.state.scenario_name,
			dataStart: data_start,
			dataEnd: data_end,
			monthlyResults: this.calcData,
		});
		try {
			localStorage.setItem('results_json', JSON.stringify(resultsExport));
		} catch (error) {
			console.warn('Could not store structured calculation results; JSON export is unavailable.', error);
		}

		let gain_month = 0;
		if (data_end.counter > 0) {
			gain_month = Number.parseInt(gain_total / data_end.counter);
		}

		// save config
		if (this.state.scenario_name !== '') {
			const resultData = {
				data_start,
				data_end,
				months: data_end.counter,
				failedMsg,
				final_total,
				gain_cash,
				gain_equity,
				gain_total,
				gain_month,
			};
			this.saveConfig(resultData);
			this.props.setModified(false);
		}

		// create table html
		const tbl = this.createTable();
		localStorage.setItem('results_html', tbl);

		let success_desc = '';
		if (showResults) {
			success_desc = failedMsg === '' ? 'Success' : 'Failed: ' + failedMsg;
			PlannerUtils().setStatusText(success_desc);

			this.props.togglePaneResults(tbl);
		} else {
			PlannerUtils().setDataValEx('final_total', Utils().formatNumber(final_total));
			PlannerUtils().setDataValEx('gain_cash', Utils().formatNumber(gain_cash));
			PlannerUtils().setDataValEx('gain_equity', Utils().formatNumber(gain_equity));
			PlannerUtils().setDataValEx('gain_total', Utils().formatNumber(gain_total));
			PlannerUtils().setDataValEx('gain_month', Utils().formatNumber(gain_month));
			PlannerUtils().setDataValEx('gain_final', Utils().formatNumber(data_end.gain_month));

			success_desc = failedMsg === '' ? 'Success' : 'Failed';
			PlannerUtils().setDataValEx('success', success_desc);

			if (failedMsg !== '') {
				PlannerUtils().addWarning('result_message', failedMsg);
			}

			this.forceUpdate();
		}
	};

	saveConfig = (resultData) => {
		const jsonData = {};

		const userData = JSON.parse(localStorage.getItem('user'));
		jsonData.user = userData;
		jsonData.result_data = resultData;

		PlannerUtils().appendConfigItem(this.state.accounts, 'account', jsonData);
		PlannerUtils().appendConfigItem(this.state.loans, 'loan', jsonData);
		PlannerUtils().appendConfigItem(this.state.properties, 'property', jsonData);

		// events
		for (const event of this.eventData.values()) {
			const eventData = JSON.parse(localStorage.getItem('event' + event.event_num));
			jsonData['event' + event.event_num] = eventData;

			if (!jsonData.user.events.includes(event.event_num)) {
				jsonData.user.events.push(event.event_num);
			}
		}

		localStorage.setItem('cfg_' + userData.safe_name, JSON.stringify(jsonData));
	};

	createHdr = (id, desc) => {
		return this.createRow(null, 0, id, desc, 'divider', 'th');
	};

	// helper: include month if within max months or at year boundary
	shouldIncludeMonth = (month) => {
		return month < this.max_months || month % 12 === 0;
	};

	// helper: handle yearly message aggregation after max_months
	prepareMessageAggregation = (data, month, id, agg) => {
		if (id !== 'messages') return data;

		agg.haveMsgs = true;

		if (month >= this.max_months) {
			if (month % 12 === 0) {
				data.messages = data.messages.concat(agg.yearly_messages);
				agg.yearly_messages = [];
			} else {
				agg.yearly_messages = agg.yearly_messages.concat(data.messages);
			}
		}
		return data;
	};

	// helper: get value for current cell (top-level vs keyed list)
	getValueForCell = (data, key, i, id) => {
		if (!key) return data[id];
		const obj = Utils().findObjectWithKey(data[key], 'num', i);
		return obj ? obj[id] : undefined;
	};

	// helper: build all cells for a row
	buildRowCells = (key, i, id, tag, className, agg) => {
		let row = '';
		for (let month = 0; month < this.calcData.length; month++) {
			let data = structuredClone(this.calcData[month]);

			data = this.prepareMessageAggregation(data, month, id, agg);

			if (this.shouldIncludeMonth(month)) {
				const val = this.getValueForCell(data, key, i, id);
				row += this.createCell(data, tag, id, val, month, className);
			}
		}
		return row;
	};

	// refactored: createRow
	createRow = (key, i, id, desc, className, tag) => {
		if (!desc) desc = this.fieldNames[id];
		if (!className) className = '';

		const agg = { yearly_messages: [], haveMsgs: false };
		const row = this.buildRowCells(key, i, id, tag, className, agg);

		let html = '';
		if (id !== 'messages' || agg.haveMsgs) {
			html = '<tr class="' + className + '">';
			html += '<th class="' + className + ' line">' + desc + '</th>';
			html += row;
			html += '</tr>';
		}
		return html;
	};

	createCell = (data, tag, id, val, months, className) => {
		if (!tag) tag = 'td';

		let html = '';
		let cls = '';
		if (tag === 'td') {
			if (val !== '') {
				if (id === 'messages') {
					if (data.messages.length > 0) {
						let title = '';
						let imgFile = '';

						for (let m in data.messages) {
							const message = data.messages[m];

							if (imgFile === '' || message.msgType === 'error') {
								imgFile = message.msgType;
							}

							title += message.msgdate + ' ' + message.msg + '\n';
							cls = ' ' + imgFile + '_image';
						}

						val = this.createHoverImg(imgFile, title, months);
					} else {
						val = '';
					}
				} else if (id === 'interest_rate') {
					if (typeof val === 'number') {
						val = val.toFixed(2) || 0;
					} else if (typeof val === 'string') {
						val = Number.parseFloat(val);
						if (Number.isNaN(val)) {
							val = 0;
						}
					} else {
						val = 0;
					}
				} else {
					if (val?.toString().indexOf('.') > -1) {
						val = Number.parseInt(val);
					}
					val = Utils().formatNumber(val);
				}
			}
		}
		html += '<' + tag + ' class="' + className + cls;
		if (months === this.max_months - 1) {
			html += ' line';
		}
		html += '" >' + val + '</' + tag + '>';
		return html;
	};

	createHoverImg = (imgFile, title, month) => {
		const img = this.createImg(imgFile, '', month);
		const titleText = title.replaceAll("\n", '<br>');

		return `
			<div class="tooltip">
				${img}
				<div class="msgHover">
					${titleText}
				</div>
			</div>
		`;
	};

	createImg = (imgFile, title) => {
		const val =
			'<img width="20" src="' + import.meta.env.BASE_URL + 'images/' + imgFile + '.png" title="' + title.trim() + '" alt="' + title.trim() + '" />';
		return val;
	};

	createTable = () => {
		let tbl = '<table id="result_table" aria-label="Monthly financial results" border="1" cellspacing="0" cellpadding="2">';

		tbl += this.createHdr('newDate', this.fieldNames['newDate']);
		tbl += this.createRow(null, 0, 'counter', this.fieldNames['counter'], 'divider');
		tbl += this.createRow(null, 0, 'messages', this.fieldNames['messages'], 'divider');

		if (this.state.accounts.length > 0) {
			for (const i of this.state.accounts) {
				const account = Utils().findObjectWithKey(this.newData.accounts, 'num', i);
				const accountName = account?.account_name || 'Account ' + i;
				const escapedAccountName = escapeHtml(accountName);
				tbl += this.createRow('accounts', i, 'balance', escapedAccountName + ' Balance');
				tbl += this.createRow('accounts', i, 'interest_rate', escapedAccountName + ' Interest Rate', 'detail');
				tbl += this.createRow('accounts', i, 'save_rate', escapedAccountName + ' Save Rate', 'divider');
			}
			tbl += this.createRow(null, 0, 'total_save', this.fieldNames['total_save'], '');
			tbl += this.createRow(null, 0, 'balance_growth', this.fieldNames['balance_growth'], '');
			tbl += this.createRow(null, 0, 'total_balance', this.fieldNames['total_balance'], 'divider bold');
		}

		if (this.state.loans.length > 0) {
			for (const j of this.state.loans) {
				tbl += this.createRow('loans', j, 'loan_amount', 'Loan ' + j + ' Amount', '');
				tbl += this.createRow('loans', j, 'monthly_payment', 'Loan ' + j + ' Payment', 'detail');
			}
			tbl += this.createRow(null, 0, 'total_debt', this.fieldNames['total_debt'], 'divider');
		}

		if (this.state.properties.length > 0) {
			for (const k of this.state.properties) {
				tbl += this.createRow('properties', k, 'property_value', 'Property ' + k + ' Value');
				tbl += this.createRow('properties', k, 'value_increase', 'Property ' + k + ' Increase', 'detail');
				tbl += this.createRow('properties', k, 'loan_amount', 'Property ' + k + ' Loan');
				tbl += this.createRow('properties', k, 'monthly_payment', 'Property ' + k + ' Payment', 'detail');
				tbl += this.createRow('properties', k, 'interest_rate', 'Property ' + k + ' Interest Rate', 'detail');
				tbl += this.createRow('properties', k, 'interest_month', 'Property ' + k + ' Interest', 'detail');
				tbl += this.createRow('properties', k, 'repayment_month', 'Property ' + k + ' Repayment', 'detail');
				tbl += this.createRow('properties', k, 'monthly_overpayment', 'Property ' + k + ' Overpayment', 'detail');
				tbl += this.createRow('properties', k, 'rent_value', 'Property ' + k + ' Rent', 'detail');
				tbl += this.createRow('properties', k, 'ltv', 'Property ' + k + ' LTV', 'detail');
				tbl += this.createRow('properties', k, 'cost', 'Property ' + k + ' Cost', 'detail');
				tbl += this.createRow('properties', k, 'equity', 'Property ' + k + ' Equity', 'divider bold');
			}
		}

		tbl += this.createRow(null, 0, 'gain_month', this.fieldNames['gain_month'], '');
		tbl += this.createRow(null, 0, 'total', this.fieldNames['total'], 'divider bold');
		tbl += '</table>';
		tbl += '<div className="clearfix"></div>';

		tbl += `
		<script>
		function handleHover(e) {
			alert('hi');
		}
		</script>
	`;
		return tbl;
	};

	render() {
		let account_names = PlannerUtils().createNamesList(this.state.accounts, 'account', 'account_name');
		const msgs = this.getAllMessages();

		return (
			<form className={classes.form} onSubmit={this.submitHandler} onChange={this.formChangeHandler} id="form1">
				<input
					type="text"
					id="scenario_name"
					data-help="plan"
					data-id="scenario_name"
					placeholder="Enter Plan Name"
					aria-label="Plan name"
					className={classes.inline_edit}
					onChange={this.onChangeStored}
					value={this.state.scenario_name}
				/>
				{this.state.accountError && (
					<div className="error_message" data-react-managed="true" role="alert" aria-live="assertive">
						{this.state.accountError}
					</div>
				)}
				<div>
					{this.state.step === 'step1' && (
						<Card>
							<div className="panel">
								<div className="panelitem" data-help="accounts">
									<div className={classes.actions}>
										<button data-id="add_button" type="button" aria-label="Add account" className={classes.increaseFont} onClick={this.addAccount}>
											+
										</button>
									</div>
									<h3>Accounts</h3>
									<div className="clearfix"></div>
									<DataValue data-type="info" title="Total Accounts" id="total_accounts" val={this.state.accounts.length} />
									<DataValue data-type="info" title="Total Balance" id="total_balance" val="" />
									<DataValue data-type="info" title="Total Save" id="total_save" val="" />
								</div>
								{this.state.accounts.map((item) => (
									<Account key={item} num={item} removeAccount={this.removeAccount} />
								))}
							</div>

							<div className="panel">
								<div className="panelitem" data-help="loans">
									<div className={classes.actions}>
										<button
											data-id="add_button"
											data-requires="account1"
											type="button"
											aria-label="Add loan"
											className={classes.increaseFont}
											onClick={this.addLoan}
										>
											+
										</button>
									</div>
									<h3>Loans</h3>
									<div className="clearfix"></div>
									<DataValue data-type="info" title="Total Loans" id="total_loans" val={this.state.properties.length} />
									<DataValue data-type="info" title="Total Debt" id="total_debt" val="" />
								</div>
								{this.state.loans.map((item) => (
									<Loan key={item} num={item} removeLoan={this.removeLoan} account_names={account_names} />
								))}
							</div>

							<div className="panel">
								<div className="panelitem" data-help="properties">
									<div className={classes.actions}>
										<button
											data-id="add_button"
											data-requires="account1"
											type="button"
											aria-label="Add property"
											className={classes.increaseFont}
											onClick={this.addProperty}
										>
											+
										</button>
									</div>
									<h3>Properties</h3>
									<div className="clearfix"></div>
									<DataValue data-type="info" title="Total Properties" id="total_properties" val={this.state.properties.length} />
									<DataValue data-type="info" title="Total Value" id="total_value" val="" />
									<DataValue data-type="info" title="Total Equity" id="total_equity" val="" />
								</div>
								{this.state.properties.map((item) => (
									<Property key={item} num={item} removeProperty={this.removeProperty} />
								))}
							</div>
							<div className="clearfix"></div>

							<div className={classes.actions} data-help="plan">
								<button data-id="events_button" data-requires="account1" data-action="advanced">
									Events
								</button>
								<button data-id="step2_button" data-requires="account1" data-action="step2">
									Next
								</button>
								<button data-id="new_plan_button" type="button" onClick={this.newScenario}>
									New
								</button>
								<button data-id="help_button" data-help="step1" type="button" onClick={this.openPopup}>
									{' '}
									Help{' '}
								</button>
							</div>
							<div className="clearfix"></div>
						</Card>
					)}

					{this.state.step === 'step2' && (
						<Card>
							<div className="panel">
								<div className="panelitem" data-help="date_range" data-id="main">
									<h3>Date Range</h3>
									<li>
										<label>
											{' '}
											Start Date: &nbsp;
											<input
												type="date"
												data-id="startdate"
												required="required"
												data-type="date"
												min="2000-01-01"
												max="2099-12-31"
												onChange={this.onChangeStored}
												value={this.state.startdate}
											/>
										</label>
									</li>
									<li>
										<label>
											{' '}
											Months: &nbsp;
											<input
												type="number"
												data-id="max_months"
												max="999"
												min="0"
												onChange={this.onChangeStored}
												value={this.state.max_months}
											/>
										</label>
									</li>
									<li>
										<label>
											{' '}
											Years: &nbsp;
											<input
												type="number"
												data-id="max_years"
												max="99"
												min="0"
												onChange={this.onChangeStored}
												value={this.state.max_years}
											/>
										</label>
									</li>

									<DataValue data-type="info" title="Total Months" id="total_months" val="" />
									<DataValue data-type="info" title="End Date" id="enddate" val="" />
								</div>

								<div className="panelitem">
									<h3>Events</h3>

									<ul className={classes.event_list}>
										{msgs.length > 0 ? (
											msgs.map((item) => (
												<div key={item.num} data-key={item.num}>
													<li>
														<div
															className={classes.msgIcon}
															dangerouslySetInnerHTML={{ __html: this.createImg(item.msgType, '') }}
														/>
														<b>{item.msgdate}</b>
														&nbsp; {item.msg}
													</li>
													<div className="clearfix"></div>
												</div>
											))
										) : (
											<li>There are no events</li>
										)}
									</ul>
								</div>
							</div>

							<div className="panel">
								<div className="panelitem" data-help="summary">
									<h3>Summary</h3>
									<DataValue data-type="info" data-prefix="currency" title="Start Total" id="start_total" val="" />
									<DataValue data-type="info" data-prefix="currency" title="Final Total" id="final_total" val="" />
									<DataValue data-type="info" data-prefix="currency" title="Cash Gain" id="gain_cash" val="" />
									<DataValue data-type="info" data-prefix="currency" title="Equity Gain" id="gain_equity" val="" />
									<DataValue data-type="info" data-prefix="currency" title="Total Gain" id="gain_total" val="" />
									<DataValue data-type="info" data-prefix="currency" title="Avg Gain/Month" id="gain_month" val="" />
									<DataValue data-type="info" data-prefix="currency" title="Final Gain/Month" id="gain_final" val="" />
									<DataValue data-type="info" title="Result" id="success" val="" />

									<div className="error_message_container">
										<div id="result_message" className="error_message hide"></div>
									</div>
									<div className="clearfix" />
								</div>
							</div>

							<div className="panel">
								<div className="panelitem" data-help="plan">
									<h3>Plan</h3>
									<li>
										<label>
											{' '}
											Plan Name: &nbsp;
											<input
												type="text"
												className={classes.wide}
												data-id="scenario_name"
												onChange={this.onChangeStored}
												value={this.state.scenario_name}
											/>
										</label>
									</li>
									<div className="hide">
										<DataValue cls="wide" data-type="info" title="Storage Key" id="storage_key" val={this.state.safe_name} />
									</div>
									<li>
										<label>
											{' '}
											Description &nbsp;
											<textarea
												className={classes.wide}
												data-id="description"
												onChange={this.onChangeStored}
												value={this.state.description}
												placeholder="Enter Description"
											/>
										</label>
									</li>
								</div>
							</div>

							<div className="clearfix"></div>
							<div className={classes.actions} data-help="plan">
								<button data-id="step1_button" data-action="step1">
									Back
								</button>
								<button data-id="save_button" data-requires="name" data-action="calculate">
									Save
								</button>
								<button className="hide" data-id="events_button" data-action="advanced">
									Events
								</button>
								<button data-id="results_button" data-action="results">
									Results
								</button>
								<button data-id="new_plan_button" type="button" onClick={this.newScenario}>
									New
								</button>
								<button data-id="help_button" type="button" data-help="step2" onClick={this.openPopup}>
									{' '}
									Help{' '}
								</button>
							</div>
							<div className="clearfix"></div>
						</Card>
					)}
				</div>
			</form>
		);
	}
}

export default PlannerForm;
