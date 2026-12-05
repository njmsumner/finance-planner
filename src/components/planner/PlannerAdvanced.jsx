import React from 'react';

import { DateUtils } from '../../utils/date-utils.js';
import { PlannerUtils } from '../../utils/planner-utils.js';
import { PopupUtils } from '../../utils/popup-utils.js';
import { Utils } from '../../utils/utils.js';
import Card from '../ui/Card';
import SelectFromList from '../ui/SelectFromList';
import ShowHtml from '../ui/ShowHtml';
import Event from './Event';
import classes from './Planner.module.css';
const eventValidationConfig = {
	target_total: { skip: true },
	target_total_balance: { skip: true },
	target_property_own: { skip: true },
	cash_payment: { requiresAmount: true, noProperty: true },
	cash_receipt: { requiresAmount: true, noProperty: true },
	cash_transfer: { requiresAmount: true, noProperty: true, checkSameAccount: true },
	change_save_rate: { requiresAmount: true, noProperty: true },
	start_payment_plan: { requiresAmount: true, noProperty: true },
	stop_payment_plan: { skip: true },
	remortgage: { checkProperty: true },
	overpayment: { checkProperty: true },
	overpayment_plan: { checkProperty: true },
	settle_mortgage: { checkProperty: true },
	sell_property: { checkProperty: true },
	buy_property: { checkProperty: true },
	let_property: { checkProperty: true },
	let_property_stop: { checkProperty: true },
};

class PlannerAdvanced extends React.Component {
	account_names = [];
	property_names = [];
	loan_names = [];
	eventData = [];
	userData = {};
	enddate;

	constructor(props) {
		super(props);

		this.defaultState = {
			scenario_name: '',
			events: [],
			account_filter: '',
			property_filter: '',
			event_filter_type: '',
		};

		this.state = { ...this.defaultState };
	}

	// React Life Cycle
	componentDidMount() {
		this.eventData = PlannerUtils().loadEventData(false);
		let sorted = this.eventData.map(({ event_num }) => event_num);
		this.setState({ events: sorted });

		this.userData = JSON.parse(localStorage.getItem('user'));
		if (localStorage.getItem('user')) {
			this.init();
		} else {
			this.setState({ ...this.defaultState });
		}
	}

	componentDidUpdate(prevProps, prevState) {
		if (prevState !== this.state) {
			localStorage.setItem('advanced', JSON.stringify(this.state));

			PlannerUtils().setStatusText('' + this.state.events.length + ' events');
		}
	}

	init = () => {
		if (!this.userData.events) this.userData.events = [];

		this.account_names = PlannerUtils().createNamesList(this.userData.accounts, 'account', 'account_name');
		this.property_names = PlannerUtils().createNamesList(this.userData.properties, 'property', 'property_name');

		const total_months = Math.max(this.userData.max_months, this.userData.max_years * 12);
		const enddateDt = DateUtils().monthsFromDate(this.userData.startdate, total_months);
		this.enddate = DateUtils().formatDateFromString(enddateDt);

		this.setState({
			scenario_name: this.userData.scenario_name,
		});
	};

	// Form Events

	openPopup = (e) => {
		PopupUtils().openPopup(e.target.dataset.help);
	};

	inputChangeHandler = (id, val) => {
		this.setState({ [id]: val });
	};

	filterChangeHandler = (e) => {
		const val = e.target.value;
		this.setState({ event_filter_type: val });
	};

	submitHandler = (event) => {
		event.preventDefault();

		PlannerUtils().clearWarnings();

		const action = event.nativeEvent.submitter.dataset.action;
		const success = this.checkEventsValid(true);
		if (success && action === 'planner') {
			this.props.togglePaneEdit();
		}
	};

	setOthersInactive = (e) => {
		const elems = document.querySelectorAll('.panelitem.active');
		elems.forEach(function (elem) {
			elem.classList.remove('active');
		});
	};
	checkEventsValid = (doSort) => {
		let success = true;

		// Reload sorted events
		this.eventData = PlannerUtils().loadEventData(false);

		if (doSort) {
			let sorted = this.eventData.map(({ event_num }) => event_num);
			this.setState({ events: sorted });
		}

		// Prepare property status
		for (const n in this.property_names) {
			const prop = this.property_names[n];
			prop.is_owned = prop.enabled;
			prop.is_settled = false;
			prop.is_rented = false;
		}

		// Validate events
		for (const k in this.eventData) {
			const evt = this.eventData[k];
			if (!evt.enabled) continue;
			const msg_id = 'event_message' + evt.event_num;

			const config = eventValidationConfig[evt.event_type];
			if (!config) continue;

			if (config.skip) {
				continue; // Skip validation for this event type
			}

			// Check amount greater than 0 if required
			if (config.requiresAmount && parseInt(evt.event_amount) === 0) {
				success = PlannerUtils().addWarning(msg_id, 'Amount must be greater than 0');
				continue;
			}

			// Check for same account transfer if required
			if (config.checkSameAccount && parseInt(evt.event_account_from) === parseInt(evt.event_account_to)) {
				success = PlannerUtils().addWarning(msg_id, 'Cannot transfer to the same account');
				continue;
			}

			// Check property flags if required
			if (config.checkProperty) {
				const property = this.findProperty(evt.event_property);
				if (!property) {
					console.warn('Could not get property from event');
					return false;
				}
				success = this.validateProperty(evt, property, msg_id);
			}
		}

		return success;
	};

	validateProperty = (evt, property, msg_id) => {
		let success = true;

		switch (evt.event_type) {
			case 'remortgage':
			case 'overpayment':
			case 'overpayment_plan':
				if (!property.is_owned) {
					success = PlannerUtils().addWarning(msg_id, 'Property not owned');
				} else if (property.is_settled) {
					success = PlannerUtils().addWarning(msg_id, 'Mortgage already settled');
				}
				break;

			case 'settle_mortgage':
				if (!property.is_owned) {
					success = PlannerUtils().addWarning(msg_id, 'Property not owned');
				} else if (property.is_settled) {
					success = PlannerUtils().addWarning(msg_id, 'Mortgage already settled');
				} else {
					property.is_settled = true;
				}
				break;

			case 'sell_property':
				if (!property.is_owned) {
					success = PlannerUtils().addWarning(msg_id, 'Property not owned');
				} else {
					property.is_owned = false;
					property.is_settled = true;
					property.is_rented = false;
				}
				break;

			case 'buy_property':
				if (property.is_owned) {
					success = PlannerUtils().addWarning(msg_id, 'Property already owned');
				} else {
					property.is_owned = true;
					property.is_settled = false;
					property.is_rented = false;
				}
				break;

			case 'let_property':
				if (!property.is_owned) {
					success = PlannerUtils().addWarning(msg_id, 'Property not owned');
				} else if (property.is_rented) {
					success = PlannerUtils().addWarning(msg_id, 'Property already let');
				} else {
					property.is_rented = true;
				}
				break;

			case 'let_property_stop':
				if (!property.is_owned) {
					success = PlannerUtils().addWarning(msg_id, 'Property not owned');
				} else if (!property.is_rented) {
					success = PlannerUtils().addWarning(msg_id, 'Property not let');
				} else {
					property.is_rented = false;
				}
				break;

			default:
				break;
		}

		return success;
	};

	findProperty = (id) => {
		for (const i in this.property_names) {
			const obj = this.property_names[i];
			if (obj.id === parseInt(id)) {
				return obj;
			}
		}
		return null;
	};

	addEvent = () => {
		this.setOthersInactive();

		// State change will cause component re-render
		const events = this.state.events;
		const new_key = events.length ? 1 + Math.max(...events) : 1;
		events.push(new_key);
		this.setState({ events: events });
	};

	removeEventKey = (key, updateState) => {
		// delete the account stored
		PlannerUtils().deleteStorageItem('event' + key);

		// remove from array
		let events = this.state.events;
		events = Utils().removeNumericKey(events, key);

		// set state
		if (updateState) {
			this.setState({ events: events });
		}
	};

	removeEvent = (e) => {
		const key = e.target.dataset.id;

		let evt = Utils().findObjectWithKey(this.eventData, 'event_num', key);
		if (!evt) {
			console.log('Could not find event with key: ' + key);
			this.removeEventKey(key, true);
			return;
		}

		evt = PlannerUtils().getEventWithDesc(evt, this.account_names, this.property_names, 'id');
		let str = evt.event_name;
		if (!str) str = evt.event_type_name;
		if (!str) str = key;

		if (!window.confirm('Delete Event: ' + str + '?')) return;
		this.removeEventKey(key, true);
	};

	removeAll = (e) => {
		if (!window.confirm('Delete All Events? ' + this.state.events.length)) return;
		for (const element of this.state.events) {
			const evt = element;
			this.removeEventKey(evt, false);
		}
		// set state
		this.setState({ events: [] });
	};

	render() {
		let columns = [];
		let displayEvents = this.state.events.filter((e) => {
			const eventData = JSON.parse(localStorage.getItem('event' + e));
			if (!eventData) {
				console.warn('Could not get event data for event: ' + e);
			}

			if (this.state.event_filter_type && this.state.event_filter_type !== eventData.event_group) {
				return false;
			}

			if (
				this.state.account_filter &&
				parseInt(this.state.account_filter) !== parseInt(eventData.event_account_from) &&
				parseInt(this.state.account_filter) !== parseInt(eventData.event_account_to)
			) {
				return false;
			}

			if (this.state.property_filter && parseInt(this.state.property_filter) !== parseInt(eventData.event_property)) {
				return false;
			}

			return true;
		});

		displayEvents.forEach((item, idx) => {
			columns.push(
				<Event
					key={item}
					num={item}
					min_date={this.userData.startdate}
					max_date={this.enddate}
					account_names={this.account_names}
					property_names={this.property_names}
					loan_names={this.loan_names}
					removeEvent={this.removeEvent}
					setOthersInactive={this.setOthersInactive}
				/>
			);

			// force wrap to next row every 3 columns
			const key = 'item' + item;
			if ((idx + 1) % 3 === 0) {
				columns.push(<div key={key} className="clearfix"></div>);
			}
		});

		return (
			<Card>
				<form className={classes.form} onSubmit={this.submitHandler} onChange={this.formChangeHandler}>
					<div className="panelWide">
						<div className="panel_filter">
							<label>
								Event Group: &nbsp;
								<select onChange={this.filterChangeHandler} value={this.state.event_filter_type}>
									<option></option>
									<option value="account">Account</option>
									<option value="property">Property</option>
									<option value="target">Target</option>
								</select>
							</label>
						</div>

						<div className="panel_filter">
							<SelectFromList
								data-id="account_filter"
								title="Account Filter"
								names={this.account_names}
								inputChangeHandler={this.inputChangeHandler}
								val={this.state.account_filter}
								optBlank={true}
							/>
						</div>

						<div className="panel_filter">
							<SelectFromList
								data-id="property_filter"
								title="Property Filter"
								names={this.property_names}
								inputChangeHandler={this.inputChangeHandler}
								val={this.state.property_filter}
								optBlank={true}
							/>
						</div>
					</div>
					<div className="clearfix"></div>

					<div className="panelWide">
						<div>{columns}</div>
						{this.state.events.length === 0 && (
							<div>
								<div className={classes.article}>There are no saved events</div>
								<div className="spacer_50"></div>
							</div>
						)}
					</div>
					<div className="clearfix"></div>

					<div className="panel">
						<div className="panelitem hide" id="help_panel" data-help="help">
							<div className={classes.actions}>
								<button data-id="close_button" type="button" aria-label="Close event types help" onClick={PlannerUtils().closeHelp}>
									{' '}
									X{' '}
								</button>
							</div>
							<h2>Event Types</h2>
							<div className={classes.context_help_container}>
								<ShowHtml filename="events1" />
							</div>
						</div>
					</div>

					<div className="clearfix"></div>

					<div className={classes.actions} data-help="advanced">
						<button data-id="ok_button" data-action="planner">
							OK
						</button>
						<button className="hide" data-id="check_button" data-action="dosort">
							Check
						</button>
						<button data-id="add_event_button" type="button" onClick={this.addEvent}>
							{' '}
							Add{' '}
						</button>
						<button data-id="clear_button" type="button" onClick={this.removeAll}>
							{' '}
							Clear{' '}
						</button>
						<button data-id="help_button" type="button" data-help="events" onClick={this.openPopup}>
							{' '}
							Help{' '}
						</button>
					</div>
					<div className="clearfix"></div>
				</form>
			</Card>
		);
	}
}

export default PlannerAdvanced;
