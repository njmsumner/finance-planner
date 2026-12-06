import React from 'react';
import { DateUtils } from '../../utils/date-utils.js';
import { PlannerUtils } from '../../utils/planner-utils.js';
import { Utils } from '../../utils/utils.js';
import NumberInput from '../ui/NumberInput';
import classes from './Planner.module.css';

const eventTypeConfig = {
	target_total: { amountDesc: 'Target Total', elements: ['elAmount'] },
	target_total_balance: { amountDesc: 'Target Total Balance', elements: ['elAmount'] },
	target_property_own: { amountDesc: 'Target Own Property', elements: ['elProperty'] },
	cash_payment: { elements: ['elAccountFrom', 'elAmount'] },
	cash_receipt: { elements: ['elAccountTo', 'elAmount'] },
	cash_transfer: { elements: ['elAccountFrom', 'elAccountTo', 'elAmount', 'elTransferType'] },
	change_save_rate: { amountDesc: 'Change Amount', elements: ['elAccountTo', 'elAmount'] },
	start_payment_plan: { amountDesc: 'Monthly Payment', elements: ['elAccountFrom', 'elAmount', 'elNumMonths'] },
	remortgage: { elements: ['elProperty', 'elInterest', 'elNumYears'] },
	overpayment: { elements: ['elAccountFrom', 'elAmount', 'elProperty'] },
	overpayment_plan: { elements: ['elAccountFrom', 'elAmount', 'elProperty', 'elNumMonths'] },
	settle_mortgage: { elements: ['elAccountFrom', 'elProperty'] },
	revalue_property: { amountDesc: 'New Value', elements: ['elAmount', 'elProperty'] },
	sell_property: { amountDesc: 'Sale Amount', elements: ['elAccountTo', 'elProperty'] },
	buy_property: { elements: ['elAccountFrom', 'elProperty'] },
	let_property: { amountDesc: 'Rent Amount', elements: ['elAccountTo', 'elAmount', 'elProperty'] },
	let_property_stop: { elements: ['elProperty'] },
};

class Event extends React.Component {
	eventData;
	eventId;
	timerForType;

	constructor(props) {
		super(props);

		this.onChangeStored = this.onChangeStored.bind(this);

		let num = this.props.num;
		this.eventId = 'event' + num;

		const def_account = this.props.account_names.length > 0 ? this.props.account_names[0].id : '';
		const def_property = this.props.property_names.length > 0 ? this.props.property_names[0].id : '';

		this.defaultState = {
			enabled: true,
			event_num: num,
			event_name: '',
			event_date: DateUtils().getNextMonth(),
			onChangeType: '',
			event_type: '',
			event_account_to: def_account,
			event_account_from: def_account,
			event_amount: '',
			event_transfer_type: 'send',
			event_property: def_property,
			event_interest: '',
			num_years: '',
			num_months: '',
		};
		this.state = { ...this.defaultState };

		this.elMain = React.createRef();
		this.elEventGroup = React.createRef();
		this.elEventType = React.createRef();
		this.elContainer = React.createRef();
		this.elAccountTo = React.createRef();
		this.elAccountFrom = React.createRef();
		this.elAmount = React.createRef();
		this.elTransferType = React.createRef();
		this.elProperty = React.createRef();
		this.elInterest = React.createRef();
		this.elNumYears = React.createRef();
		this.elNumMonths = React.createRef();
	}

	// React Life Cycle
	componentDidMount = () => {
		this.eventData = JSON.parse(localStorage.getItem(this.eventId));
		if (localStorage.getItem(this.eventId)) {
			this.setState({ ...this.eventData });
		} else {
			this.setState({ ...this.defaultState });
		}

		this.useTimerForType();
	};

	componentDidUpdate(prevProps, prevState) {
		if (prevState !== this.state) {
			const event = { ...this.state };
			localStorage.setItem(this.eventId, JSON.stringify(event));
		}
	}

	componentWillUnmount() {
		clearTimeout(this.timerForType);
	}

	useTimerForType = () => {
		this.timerForType = setTimeout(() => {
			this.setAvailableTypes(this.elEventGroup.current);
			this.onChangeGroup(this.state.event_group);

			this.setAvailableTypes(this.elEventType.current);
			this.onChangeType(this.state.event_type);

			Utils().enableEditDateFields();
		}, 50);
	};

	// amount field
	inputChangeHandler = (id, val) => {
		this.setState({ [id]: val });

		this.setActiveClass();
	};

	// Form Events

	onChangeStored = (e) => {
		const val = e.target.value;
		const id = e.target.dataset.id;

		if (id === 'enabled') {
			this.setState({ enabled: e.target.checked });
		} else {
			this.setState({ [id]: val });
		}

		if (id === 'event_group') {
			this.setState({ event_type: '' });
			this.onChangeType('');

			this.onChangeGroup(val);
		} else if (id === 'event_type') {
			this.onChangeType(val);
		}

		this.setActiveClass();
	};

	onChangeGroup = (event_group) => {
		// show the group opts
		const elEventType = this.elEventType.current;
		if (!elEventType) return;

		Array.from(elEventType.options).forEach(function (opt_element) {
			let opt_group = opt_element.dataset.group;

			opt_element.classList.remove('hide');
			if (opt_group !== event_group && opt_group !== '') {
				opt_element.classList.add('hide');
			}
		});
	};

	setAvailableTypes = (elementRef) => {
		if (!elementRef) return;

		// set the available options
		const account1 = this.props.account_names.length > 0;
		const account2 = this.props.account_names.length > 1;
		const loan1 = this.props.loan_names ? this.props.loan_names.length > 0 : false;
		const property1 = this.props.property_names.length > 0;
		const property_to_buy = this.props.property_names.filter((obj) => !obj.enabled).length;

		Array.from(elementRef.options).forEach(function (opt_element) {
			let opt_requires = opt_element.dataset.requires;

			if (opt_requires === 'account1' && !account1) {
				opt_element.setAttribute('disabled', true);
			}
			if (opt_requires === 'account2' && !account2) {
				opt_element.setAttribute('disabled', true);
			}
			if (opt_requires === 'loan1' && !loan1) {
				opt_element.setAttribute('disabled', true);
			}
			if (opt_requires === 'property1' && !property1) {
				opt_element.setAttribute('disabled', true);
			}
			if (opt_requires === 'property_to_buy' && !property_to_buy) {
				opt_element.setAttribute('disabled', true);
			}
		});
	};

	onChangeType = (event_type) => {
		const elContainer = this.elContainer.current;

		elContainer.querySelectorAll('input,select').forEach(function (elem) {
			elem.removeAttribute('required');
		});

		// Hide all elements initially
		const allElements = [
			this.elAccountTo,
			this.elAccountFrom,
			this.elProperty,
			this.elAmount,
			this.elTransferType,
			this.elInterest,
			this.elNumYears,
			this.elNumMonths,
		];
		allElements.forEach((el) => el.current.classList.add('hide'));

		// Get the configuration for the selected event type
		const config = eventTypeConfig[event_type];

		if (config) {
			// Show the relevant elements
			config.elements.forEach((el) => {
				this[el].current.classList.remove('hide');
				this[el].current.querySelectorAll('input,select').forEach(function (elem) {
					elem.setAttribute('required', true);
				});
			});

			// Set the amount description
			if (config.amountDesc && this.elAmount.current) {
				this.elAmount.current.querySelector('span').innerHTML = config.amountDesc;
				this.elAmount.current.querySelector('input').dataset.title = config.amountDesc;
			}
		}

		elContainer.classList.remove('hide');
	};

	setActiveClass = () => {
		this.props.setOthersInactive();

		const elMain = this.elMain.current;
		elMain.classList.add('active');

		PlannerUtils().clearWarnings();
	};

	render() {
		const msg_elem = 'event_message' + this.props.num;

		return (
			<div>
				<div className="panelitem wide highlight" ref={this.elMain} data-help="event">
					<div className={classes.actions}>
						<button id="delete_button" type="button" data-id={this.props.num} aria-label={`Delete event ${this.props.num}`} onClick={this.props.removeEvent}>
							{' '}
							X{' '}
						</button>
					</div>

					<input
						data-title="Event Name"
						type="text"
						data-inline="true"
						data-id="event_name"
						placeholder="Enter Name"
						aria-label={`Event ${this.props.num} name`}
						className={classes.inline_edit}
						onChange={this.onChangeStored}
						value={this.state.event_name}
					/>
					<div className="clearfix" />

					<ul className="event_list">
						<li>
							<label>
								{' '}
								Event Date: &nbsp;
								<input
									type="date"
									required="required"
									data-key="event"
									data-id="event_date"
									data-type="date"
									min={this.props.min_date}
									max="2099-12-31"
									onChange={this.onChangeStored}
									value={this.state.event_date}
								/>
							</label>
						</li>
						<li>
							<label>
								{' '}
								Select Group: &nbsp;
								<select
									required
									data-key="event"
									data-id="event_group"
									onChange={this.onChangeStored}
									value={this.state.event_group}
									ref={this.elEventGroup}
								>
									<option></option>
									<option data-requires="account1" value="account">
										Account
									</option>
									<option data-requires="property1" value="property">
										Property
									</option>
									<option data-requires="" value="target">
										Target
									</option>
								</select>
							</label>
						</li>
						<li>
							<label>
								{' '}
								Event Type: &nbsp;
								<select
									required
									data-key="event"
									data-id="event_type"
									onChange={this.onChangeStored}
									value={this.state.event_type}
									ref={this.elEventType}
								>
								<option data-group=""></option>
								<option className="hide" data-requires="" data-group="target" value="target_total_balance">
									Total Balance
								</option>
								<option className="hide" data-requires="" data-group="target" value="target_total">
									Total
								</option>
								<option className="hide" data-requires="" data-group="target" value="target_property_own">
									Own property
								</option>

								<option className="hide" data-requires="account1" data-group="account" value="cash_payment">
									Cash Payment
								</option>
								<option className="hide" data-requires="account1" data-group="account" value="cash_receipt">
									Cash Receipt
								</option>
								<option className="hide" data-requires="account2" data-group="account" value="cash_transfer">
									Cash Transfer
								</option>
								<option className="hide" data-requires="account1" data-group="account" value="change_save_rate">
									Change Save Rate
								</option>
								<option className="hide" data-requires="account1" data-group="account" value="start_payment_plan">
									Start Payment Plan
								</option>
								<option className="hide" data-requires="property1" data-group="property" value="remortgage">
									Remortgage
								</option>
								<option className="hide" data-requires="property1" data-group="property" value="overpayment">
									Overpayment
								</option>
								<option className="hide" data-requires="property1" data-group="property" value="overpayment_plan">
									Overpayment Plan
								</option>
								<option className="hide" data-requires="property1" data-group="property" value="settle_mortgage">
									Settle Mortgage
								</option>
								<option className="hide" data-requires="property1" data-group="property" value="revalue_property">
									Revalue Property
								</option>
								<option className="hide" data-requires="property1" data-group="property" value="sell_property">
									Sell Property
								</option>
								<option className="hide" data-requires="property1" data-group="property" value="let_property">
									Let Property
								</option>
								<option className="hide" data-requires="property1" data-group="property" value="let_property_stop">
									Stop Property Let
								</option>
								<option className="hide" data-requires="property_to_buy" data-group="property" value="buy_property">
									Buy Property
								</option>
								</select>
							</label>
						</li>
						<li>
							<label>
								{' '}
								Enabled: &nbsp;
								<input
									data-title="Enabled"
									type="checkbox"
									data-key="event"
									data-id="enabled"
									onChange={this.onChangeStored}
									checked={this.state.enabled}
								/>
							</label>
						</li>
					</ul>

					<div ref={this.elContainer} className="hide">
						<ul className="event_list">
						<li ref={this.elProperty} className="hide">
							<label>
								{' '}
								Property: &nbsp;
								<select data-key="event" data-id="event_property" onChange={this.onChangeStored} value={this.state.event_property} required>
									{this.props.property_names.map((item) => (
										<option key={item.id} value={item.id}>
											{' '}
											{item.name}{' '}
										</option>
									))}
								</select>
							</label>
						</li>

						<li ref={this.elAccountFrom} className="hide">
							<label>
								{' '}
								From Account: &nbsp;
								<select
									data-key="event"
									data-id="event_account_from"
									onChange={this.onChangeStored}
									value={this.state.event_account_from}
									required
								>
									{this.props.account_names.map((item) => (
										<option key={item.id} value={item.id}>
											{' '}
											{item.name}{' '}
										</option>
									))}
									{this.props.account_names.length > 2 && this.state.event_type === 'cash_transfer' && (
										<option key="all" value={'All'}>
											All
										</option>
									)}
									{this.props.account_names.length > 1 && this.state.event_type === 'overpayment' && (
										<option disabled key="any" value={'Any'}>
											Any
										</option>
									)}
								</select>
							</label>
						</li>

						<li ref={this.elAccountTo} className="hide">
							<label>
								{' '}
								To Account: &nbsp;
								<select data-key="event" data-id="event_account_to" onChange={this.onChangeStored} value={this.state.event_account_to} required>
									{this.props.account_names.map((item) => (
										<option key={item.id} value={item.id}>
											{' '}
											{item.name}{' '}
										</option>
									))}
								</select>
							</label>
						</li>

						<li>
						<NumberInput
							data-id="event_amount"
							title="Amount"
							required="required"
							ref={this.elAmount}
							inputChangeHandler={this.inputChangeHandler}
							val={this.state.event_amount}
						/>
						</li>

						<li ref={this.elTransferType} className="hide">
							<label>
								{' '}
								Transfer Type: &nbsp;
								<select
									data-key="event"
									data-id="event_transfer_type"
									onChange={this.onChangeStored}
									value={this.state.event_transfer_type}
									required
								>
									<option value="send">Send</option>
									<option value="keep">Keep</option>
								</select>
							</label>
						</li>

						<li ref={this.elInterest} className="hide">
							<label>
								{' '}
								Interest Rate: &nbsp;
								<input
									type="number"
									data-id="event_interest"
									required="required"
									min="0"
									max="100"
									step="0.01"
									data-type="percent"
									onChange={this.onChangeStored}
									value={this.state.event_interest}
								/>
							</label>
						</li>

						<li ref={this.elNumYears} className="hide">
							<label>
								{' '}
								Number of Years: &nbsp;
								<input
									type="number"
									data-id="num_years"
									required="required"
									min="1"
									max="99"
									step="1"
									onChange={this.onChangeStored}
									value={this.state.num_years}
								/>
							</label>
						</li>
						<li ref={this.elNumMonths} className="hide">
							<label>
								{' '}
								Number of Months: &nbsp;
								<input
									type="number"
									data-id="num_months"
									required="required"
									min="1"
									max="999"
									step="1"
									onChange={this.onChangeStored}
									value={this.state.num_months}
								/>
							</label>
						</li>
						</ul>
					</div>

					<div className="error_message_container">
						<div id={msg_elem} className="error_message hide" />
					</div>
					<div className="clearfix" />
				</div>
			</div>
		);
	}
}

export default Event;
