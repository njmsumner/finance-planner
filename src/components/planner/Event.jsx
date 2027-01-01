import React from 'react';
import { DateUtils } from '../../utils/date-utils.js';
import { PlannerUtils } from '../../utils/planner-utils.js';
import { Utils } from '../../utils/utils.js';
import NumberInput from '../ui/NumberInput';
import classes from './Planner.module.css';

const EVENT_ID_PREFIX = 'event';
const EMPTY_VALUE = '';
const INVALID_EVENT_WARNING = 'Could not load saved event: ';
const EVENT_SAVE_WARNING = 'Could not save event: ';
const EVENT_GROUPS = new Set(['', 'account', 'property', 'target']);
const EVENT_TEXT_FIELDS = new Set([
  'event_name',
  'event_date',
  'event_group',
  'event_type',
  'event_account_to',
  'event_account_from',
  'event_amount',
  'event_transfer_type',
  'event_property',
  'event_interest',
  'num_years',
  'num_months',
]);
const EVENT_BOOLEAN_FIELDS = new Set(['enabled', 'event_repeat_monthly']);

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function getOptionItems(value) {
  if (!Array.isArray(value)) return [];

  return value.filter(
    (item) =>
      isRecord(item) &&
      (typeof item.id === 'string' || (typeof item.id === 'number' && Number.isFinite(item.id))) &&
      typeof item.name === 'string',
  );
}

function normalizeText(value, fallback) {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return fallback;
}

function normalizeEventData(value, defaultState) {
  if (!isRecord(value)) return { ...defaultState };

  const eventData = { ...defaultState };
  EVENT_TEXT_FIELDS.forEach((field) => {
    eventData[field] = normalizeText(value[field], defaultState[field]);
  });

  if (!EVENT_GROUPS.has(eventData.event_group)) eventData.event_group = defaultState.event_group;
  if (!EVENT_TYPES.has(eventData.event_type)) eventData.event_type = defaultState.event_type;
  if (!['send', 'keep'].includes(eventData.event_transfer_type)) {
    eventData.event_transfer_type = defaultState.event_transfer_type;
  }
  eventData.enabled = typeof value.enabled === 'boolean' ? value.enabled : defaultState.enabled;
  eventData.event_repeat_monthly =
    typeof value.event_repeat_monthly === 'boolean' ? value.event_repeat_monthly : defaultState.event_repeat_monthly;

  return eventData;
}

function loadSavedEvent(eventId, defaultState) {
  let rawData;
  try {
    rawData = localStorage.getItem(eventId);
  } catch (error) {
    console.warn(INVALID_EVENT_WARNING + eventId, error);
    return { ...defaultState };
  }

  if (rawData === null) return { ...defaultState };

  let savedData;
  try {
    savedData = JSON.parse(rawData);
  } catch (error) {
    console.warn(INVALID_EVENT_WARNING + eventId, error);
    return { ...defaultState };
  }

  if (!isRecord(savedData)) console.warn(INVALID_EVENT_WARNING + eventId);
  return normalizeEventData(savedData, defaultState);
}

const eventTypeConfig = {
  target_total: { amountDesc: 'Target Total', elements: ['elAmount'] },
  target_total_balance: {
    amountDesc: 'Target Total Balance',
    elements: ['elAmount'],
  },
  target_property_own: {
    amountDesc: 'Target Own Property',
    elements: ['elProperty'],
  },
  cash_payment: { elements: ['elAccountFrom', 'elAmount'] },
  cash_receipt: { elements: ['elAccountTo', 'elAmount'] },
  cash_transfer: {
    elements: ['elAccountFrom', 'elAccountTo', 'elAmount', 'elTransferType'],
  },
  change_save_rate: {
    amountDesc: 'Change Amount',
    elements: ['elAccountTo', 'elAmount'],
  },
  start_payment_plan: {
    amountDesc: 'Monthly Payment',
    elements: ['elAccountFrom', 'elAmount', 'elNumMonths'],
  },
  remortgage: { elements: ['elProperty', 'elInterest', 'elNumYears'] },
  overpayment: { elements: ['elAccountFrom', 'elAmount', 'elProperty'] },
  overpayment_plan: {
    elements: ['elAccountFrom', 'elAmount', 'elProperty', 'elNumMonths'],
  },
  settle_mortgage: { elements: ['elAccountFrom', 'elProperty'] },
  revalue_property: {
    amountDesc: 'New Value',
    elements: ['elAmount', 'elProperty'],
  },
  sell_property: {
    amountDesc: 'Sale Amount',
    elements: ['elAccountTo', 'elProperty'],
  },
  buy_property: { elements: ['elAccountFrom', 'elProperty'] },
  let_property: {
    amountDesc: 'Rent Amount',
    elements: ['elAccountTo', 'elAmount', 'elProperty'],
  },
  let_property_stop: { elements: ['elProperty'] },
};
const EVENT_TYPES = new Set(Object.keys(eventTypeConfig));

class Event extends React.Component {
  eventData;
  eventId;
  timerForType;

  constructor(props) {
    super(props);

    this.onChangeStored = this.onChangeStored.bind(this);

    const num = this.props.num;
    this.eventId = EVENT_ID_PREFIX + num;

    const accounts = getOptionItems(this.props.account_names);
    const properties = getOptionItems(this.props.property_names);
    const defaultAccount = accounts.length > 0 ? String(accounts[0].id) : EMPTY_VALUE;
    const defaultProperty = properties.length > 0 ? String(properties[0].id) : EMPTY_VALUE;

    this.defaultState = {
      enabled: true,
      event_num: num,
      event_name: EMPTY_VALUE,
      event_date: DateUtils().getNextMonth(),
      event_group: EMPTY_VALUE,
      event_type: EMPTY_VALUE,
      event_account_to: defaultAccount,
      event_account_from: defaultAccount,
      event_amount: EMPTY_VALUE,
      event_transfer_type: 'send',
      event_property: defaultProperty,
      event_interest: EMPTY_VALUE,
      num_years: EMPTY_VALUE,
      num_months: EMPTY_VALUE,
      event_repeat_monthly: false,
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
    this.elRepeatMonthly = React.createRef();
  }

  // React Life Cycle
  componentDidMount = () => {
    this.setState(loadSavedEvent(this.eventId, this.defaultState));
    this.useTimerForType();
  };

  componentDidUpdate(_prevProps, prevState) {
    if (prevState === this.state) return;

    try {
      localStorage.setItem(this.eventId, JSON.stringify(this.state));
    } catch (error) {
      console.warn(EVENT_SAVE_WARNING + this.eventId, error);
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
    if (id !== 'event_amount' || typeof val !== 'string') return;
    this.setState({ event_amount: val });

    this.setActiveClass();
  };

  // Form Events

  onChangeStored = (e) => {
    const target = e?.target;
    const id = target?.dataset?.id;
    if (!EVENT_TEXT_FIELDS.has(id) && !EVENT_BOOLEAN_FIELDS.has(id)) return;

    if (EVENT_BOOLEAN_FIELDS.has(id)) {
      if (typeof target.checked !== 'boolean') return;
      this.setState({ [id]: target.checked });
    } else {
      if (typeof target.value !== 'string') return;

      if (
        (id === 'event_group' && !EVENT_GROUPS.has(target.value)) ||
        (id === 'event_type' && target.value !== EMPTY_VALUE && !EVENT_TYPES.has(target.value))
      ) {
        return;
      }
      this.setState({ [id]: target.value });
    }

    if (id === 'event_group') {
      this.setState({ event_type: EMPTY_VALUE });
      this.onChangeType(EMPTY_VALUE);
      this.onChangeGroup(target.value);
    } else if (id === 'event_type') {
      this.onChangeType(target.value);
    }

    this.setActiveClass();
  };

  onChangeGroup = (event_group) => {
    // show the group opts
    const elEventType = this.elEventType.current;
    if (!elEventType?.options) return;

    Array.from(elEventType.options).forEach(function (opt_element) {
      let opt_group = opt_element.dataset.group;

      opt_element.classList.remove('hide');
      if (opt_group !== event_group && opt_group !== '') {
        opt_element.classList.add('hide');
      }
    });
  };

  setAvailableTypes = (elementRef) => {
    if (!elementRef?.options) return;

    // set the available options
    const accounts = getOptionItems(this.props.account_names);
    const properties = getOptionItems(this.props.property_names);
    const availability = {
      account1: accounts.length > 0,
      account2: accounts.length > 1,
      loan1: Array.isArray(this.props.loan_names) && this.props.loan_names.length > 0,
      property1: properties.length > 0,
      property_to_buy: properties.some((property) => !property.enabled),
    };

    Array.from(elementRef.options).forEach((option) => {
      const requirement = option.dataset.requires;
      if (Object.hasOwn(availability, requirement)) {
        option.disabled = !availability[requirement];
      }
    });
  };

  onChangeType = (event_type) => {
    const elContainer = this.elContainer.current;
    if (!elContainer) return;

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
      this.elRepeatMonthly,
    ];
    allElements.forEach((el) => el.current?.classList.add('hide'));

    // Get the configuration for the selected event type
    const config = eventTypeConfig[event_type];

    if (config) {
      // Show the relevant elements
      config.elements.forEach((el) => {
        const element = this[el]?.current;
        if (!element) return;
        element.classList.remove('hide');
        element.querySelectorAll('input,select').forEach(function (elem) {
          elem.setAttribute('required', true);
        });
      });

      // Set the amount description
      if (config.amountDesc) {
        const amountLabel = this.elAmount.current?.querySelector('span');
        const amountInput = this.elAmount.current?.querySelector('input');
        if (amountLabel) amountLabel.textContent = config.amountDesc;
        if (amountInput) amountInput.dataset.title = config.amountDesc;
      }
    }

    if (event_type === 'cash_payment') this.elRepeatMonthly.current?.classList.remove('hide');

    elContainer.classList.remove('hide');
  };

  setActiveClass = () => {
    if (typeof this.props.setOthersInactive === 'function') this.props.setOthersInactive();

    const elMain = this.elMain.current;
    if (!elMain) return;
    elMain.classList.add('active');

    PlannerUtils().clearWarnings();
  };

  render() {
    const accounts = getOptionItems(this.props.account_names);
    const properties = getOptionItems(this.props.property_names);
    const msg_elem = 'event_message' + this.props.num;

    return (
      <div>
        <div className="panelitem wide highlight" ref={this.elMain} data-id={this.eventId} data-help="event">
          <div className={classes.actions}>
            <button
              type="button"
              data-id={this.props.num}
              aria-label={`Delete event ${this.props.num}`}
              onClick={this.props.removeEvent}
            >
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
                  aria-label={`Event ${this.props.num} event date`}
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
                  aria-label={`Event ${this.props.num} select group`}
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
                  aria-label={`Event ${this.props.num} event type`}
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
                  aria-label={`Event ${this.props.num} enabled`}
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
                  <select
                    data-key="event"
                    data-id="event_property"
                    aria-label={`Event ${this.props.num} property`}
                    onChange={this.onChangeStored}
                    value={this.state.event_property}
                    required
                  >
                    {properties.map((item) => (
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
                    aria-label={`Event ${this.props.num} from account`}
                    onChange={this.onChangeStored}
                    value={this.state.event_account_from}
                    required
                  >
                    {accounts.map((item) => (
                      <option key={item.id} value={item.id}>
                        {' '}
                        {item.name}{' '}
                      </option>
                    ))}
                    {accounts.length > 2 && this.state.event_type === 'cash_transfer' && (
                      <option key="all" value={'All'}>
                        All
                      </option>
                    )}
                    {accounts.length > 1 && this.state.event_type === 'overpayment' && (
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
                  <select
                    data-key="event"
                    data-id="event_account_to"
                    aria-label={`Event ${this.props.num} to account`}
                    onChange={this.onChangeStored}
                    value={this.state.event_account_to}
                    required
                  >
                    {accounts.map((item) => (
                      <option key={item.id} value={item.id}>
                        {' '}
                        {item.name}{' '}
                      </option>
                    ))}
                  </select>
                </label>
              </li>

              <li ref={this.elAmount} className="hide">
                <NumberInput
                  data-id="event_amount"
                  title="Amount"
                  ariaLabel={`Event ${this.props.num} amount`}
                  required="required"
                  inputChangeHandler={this.inputChangeHandler}
                  val={this.state.event_amount}
                />
              </li>

              <li ref={this.elRepeatMonthly} className="hide">
                <label>
                  Repeat monthly: &nbsp;
                  <input
                    type="checkbox"
                    data-key="event"
                    data-id="event_repeat_monthly"
                    aria-label={`Event ${this.props.num} repeat monthly through the plan`}
                    onChange={this.onChangeStored}
                    checked={this.state.event_repeat_monthly}
                  />
                </label>
              </li>

              <li ref={this.elTransferType} className="hide">
                <label>
                  {' '}
                  Transfer Type: &nbsp;
                  <select
                    data-key="event"
                    data-id="event_transfer_type"
                    aria-label={`Event ${this.props.num} transfer type`}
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
                    aria-label={`Event ${this.props.num} interest rate`}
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
                    aria-label={`Event ${this.props.num} number of years`}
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
                    aria-label={`Event ${this.props.num} number of months`}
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
