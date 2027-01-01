import React from 'react';

import { DateUtils } from '../../utils/date-utils.js';
import { PlannerUtils } from '../../utils/planner-utils.js';
import { PopupUtils } from '../../utils/popup-utils.js';
import { requestConfirmation } from '../../utils/confirmation.js';
import { Utils } from '../../utils/utils.js';
import Card from '../ui/Card';
import SelectFromList from '../ui/SelectFromList';
import ShowHtml from '../ui/ShowHtml';
import Event from './Event';
import classes from './Planner.module.css';

const USER_STORAGE_KEY = 'user';
const ADVANCED_STORAGE_KEY = 'advanced';
const INVALID_USER_WARNING = 'Could not load saved user data for advanced planner.';
const INVALID_EVENT_WARNING = 'Could not load saved event data for advanced planner.';
const MISSING_EVENT_WARNING = 'Could not get event data for event: ';
const MISSING_PROPERTY_WARNING = 'Could not get property from event';
const AMOUNT_WARNING = 'Amount must be greater than 0';
const SAME_ACCOUNT_WARNING = 'Cannot transfer to the same account';
const PROPERTY_WARNING = 'Property not owned';
const MORTGAGE_SETTLED_WARNING = 'Mortgage already settled';
const PROPERTY_OWNED_WARNING = 'Property already owned';
const PROPERTY_LET_WARNING = 'Property already let';
const PROPERTY_NOT_LET_WARNING = 'Property not let';
const EVENT_GROUP_OPTIONS = [
  { value: '', label: '' },
  { value: 'account', label: 'Account' },
  { value: 'property', label: 'Property' },
  { value: 'target', label: 'Target' },
];
const QUICK_ADD_EVENT_OPTIONS = [
  { group: 'account', value: 'cash_payment', label: 'Cash Payment' },
  { group: 'account', value: 'cash_receipt', label: 'Cash Receipt' },
  { group: 'account', value: 'cash_transfer', label: 'Cash Transfer' },
  { group: 'account', value: 'change_save_rate', label: 'Change Save Rate' },
  {
    group: 'account',
    value: 'start_payment_plan',
    label: 'Start Payment Plan',
  },
  { group: 'property', value: 'remortgage', label: 'Remortgage' },
  { group: 'property', value: 'overpayment', label: 'Overpayment' },
  { group: 'property', value: 'overpayment_plan', label: 'Overpayment Plan' },
  { group: 'property', value: 'settle_mortgage', label: 'Settle Mortgage' },
  { group: 'property', value: 'revalue_property', label: 'Revalue Property' },
  { group: 'property', value: 'sell_property', label: 'Sell Property' },
  { group: 'property', value: 'let_property', label: 'Let Property' },
  { group: 'property', value: 'let_property_stop', label: 'Stop Property Let' },
  { group: 'property', value: 'buy_property', label: 'Buy Property' },
  { group: 'target', value: 'target_total_balance', label: 'Total Balance' },
  { group: 'target', value: 'target_total', label: 'Total' },
  { group: 'target', value: 'target_property_own', label: 'Own Property' },
];

const eventValidationConfig = {
  target_total: { requiresAmount: true },
  target_total_balance: { requiresAmount: true },
  target_property_own: { skip: true },
  cash_payment: { requiresAmount: true, noProperty: true },
  cash_receipt: { requiresAmount: true, noProperty: true },
  cash_transfer: {
    requiresAmount: true,
    noProperty: true,
    checkSameAccount: true,
  },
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

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function parseStoredObject(key, warning) {
  const storedValue = localStorage.getItem(key);
  if (storedValue === null) return null;

  try {
    const parsedValue = JSON.parse(storedValue);
    if (!isRecord(parsedValue)) {
      console.warn(warning);
      return null;
    }
    return parsedValue;
  } catch (error) {
    console.warn(warning, error);
    return null;
  }
}

function isPositiveAmount(value) {
  if (typeof value !== 'string' && typeof value !== 'number') return false;
  const normalizedValue = String(value).replaceAll(',', '').trim();
  if (!/^-?(?:\d+\.?\d*|\.\d+)$/.test(normalizedValue)) return false;

  const amount = Number(normalizedValue);
  return Number.isFinite(amount) && amount > 0;
}

function parseIntegerId(value) {
  if (value === '' || value === null || value === undefined) return null;
  const id = Number(value);
  return Number.isInteger(id) ? id : null;
}

class PlannerAdvanced extends React.Component {
  account_names = [];
  property_names = [];
  loan_names = [];
  eventData = [];
  userData = {};
  enddate;
  eventDataLoadFailed = false;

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
    this.eventData = this.loadEventData();
    this.setState({ events: this.eventData.map(({ event_num }) => event_num) });

    this.userData = parseStoredObject(USER_STORAGE_KEY, INVALID_USER_WARNING);
    if (this.userData) {
      this.init();
    } else {
      this.userData = {};
      this.setState({ ...this.defaultState });
    }
  }

  componentDidUpdate(_prevProps, prevState) {
    if (prevState !== this.state) {
      localStorage.setItem(ADVANCED_STORAGE_KEY, JSON.stringify(this.state));

      PlannerUtils().setStatusText('' + this.state.events.length + ' events');
    }
  }

  loadEventData = () => {
    try {
      const eventData = PlannerUtils().loadEventData(false);
      if (!Array.isArray(eventData)) {
        console.warn(INVALID_EVENT_WARNING);
        this.eventDataLoadFailed = true;
        return [];
      }
      this.eventDataLoadFailed = false;
      return eventData.filter(isRecord);
    } catch (error) {
      console.warn(INVALID_EVENT_WARNING, error);
      this.eventDataLoadFailed = true;
      return [];
    }
  };

  init = () => {
    const accounts = Array.isArray(this.userData.accounts) ? this.userData.accounts : [];
    const properties = Array.isArray(this.userData.properties) ? this.userData.properties : [];
    const maxMonths = Number.isFinite(Number(this.userData.max_months)) ? Number(this.userData.max_months) : 0;
    const maxYears = Number.isFinite(Number(this.userData.max_years)) ? Number(this.userData.max_years) : 0;
    const startDate = typeof this.userData.startdate === 'string' ? this.userData.startdate : '';

    this.account_names = PlannerUtils().createNamesList(accounts, 'account', 'account_name');
    this.property_names = PlannerUtils().createNamesList(properties, 'property', 'property_name');

    const totalMonths = Math.max(maxMonths, maxYears * 12);
    const enddateDt = DateUtils().monthsFromDate(startDate, totalMonths);
    this.enddate = DateUtils().formatDateFromString(enddateDt);

    this.setState({
      scenario_name: typeof this.userData.scenario_name === 'string' ? this.userData.scenario_name : '',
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

  setOthersInactive = () => {
    const elems = document.querySelectorAll('.panelitem.active');
    elems.forEach(function (elem) {
      elem.classList.remove('active');
    });
  };
  checkEventsValid = (doSort) => {
    let success = true;

    // Reload sorted events
    this.eventData = this.loadEventData();
    if (this.eventDataLoadFailed) return false;

    if (doSort) {
      this.setState({
        events: this.eventData.map(({ event_num }) => event_num),
      });
    }

    // Prepare property status
    for (const prop of this.property_names) {
      prop.is_owned = prop.enabled;
      prop.is_settled = false;
      prop.is_rented = false;
    }

    // Validate events
    for (const evt of this.eventData) {
      if (!evt.enabled) continue;
      const msg_id = 'event_message' + evt.event_num;

      const config = eventValidationConfig[evt.event_type];
      if (!config) continue;

      if (config.skip) {
        continue; // Skip validation for this event type
      }

      // Check amount greater than 0 if required
      if (config.requiresAmount && !isPositiveAmount(evt.event_amount)) {
        success = PlannerUtils().addWarning(msg_id, AMOUNT_WARNING) && success;
        continue;
      }

      // Check for same account transfer if required
      const accountFrom = parseIntegerId(evt.event_account_from);
      const accountTo = parseIntegerId(evt.event_account_to);
      if (config.checkSameAccount && accountFrom !== null && accountFrom === accountTo) {
        success = PlannerUtils().addWarning(msg_id, SAME_ACCOUNT_WARNING) && success;
        continue;
      }

      // Check property flags if required
      if (config.checkProperty) {
        const property = this.findProperty(evt.event_property);
        if (!property) {
          console.warn(MISSING_PROPERTY_WARNING);
          return false;
        }
        success = this.validateProperty(evt, property, msg_id) && success;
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
          success = PlannerUtils().addWarning(msg_id, PROPERTY_WARNING);
        } else if (property.is_settled) {
          success = PlannerUtils().addWarning(msg_id, MORTGAGE_SETTLED_WARNING);
        }
        break;

      case 'settle_mortgage':
        if (!property.is_owned) {
          success = PlannerUtils().addWarning(msg_id, PROPERTY_WARNING);
        } else if (property.is_settled) {
          success = PlannerUtils().addWarning(msg_id, MORTGAGE_SETTLED_WARNING);
        } else {
          property.is_settled = true;
        }
        break;

      case 'sell_property':
        if (!property.is_owned) {
          success = PlannerUtils().addWarning(msg_id, PROPERTY_WARNING);
        } else {
          property.is_owned = false;
          property.is_settled = true;
          property.is_rented = false;
        }
        break;

      case 'buy_property':
        if (property.is_owned) {
          success = PlannerUtils().addWarning(msg_id, PROPERTY_OWNED_WARNING);
        } else {
          property.is_owned = true;
          property.is_settled = false;
          property.is_rented = false;
        }
        break;

      case 'let_property':
        if (!property.is_owned) {
          success = PlannerUtils().addWarning(msg_id, PROPERTY_WARNING);
        } else if (property.is_rented) {
          success = PlannerUtils().addWarning(msg_id, PROPERTY_LET_WARNING);
        } else {
          property.is_rented = true;
        }
        break;

      case 'let_property_stop':
        if (!property.is_owned) {
          success = PlannerUtils().addWarning(msg_id, PROPERTY_WARNING);
        } else if (!property.is_rented) {
          success = PlannerUtils().addWarning(msg_id, PROPERTY_NOT_LET_WARNING);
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
    const propertyId = parseIntegerId(id);
    if (propertyId === null) return null;
    return this.property_names.find((property) => parseIntegerId(property.id) === propertyId) || null;
  };

  addEvent = (eventGroup = '', eventType = '') => {
    this.setOthersInactive();

    const events = Array.isArray(this.state.events) ? this.state.events : [];
    const newKey = events.length ? 1 + Math.max(...events) : 1;
    try {
      localStorage.setItem('event' + newKey, JSON.stringify({ event_group: eventGroup, event_type: eventType }));
    } catch (error) {
      console.warn('Could not initialize event data for event: ' + newKey, error);
      return;
    }
    this.setState({ events: [...events, newKey] });
  };

  quickAddEvent = (e) => {
    const selectedOption = QUICK_ADD_EVENT_OPTIONS.find(({ value }) => value === e.currentTarget.value);
    e.currentTarget.value = '';
    if (selectedOption) this.addEvent(selectedOption.group, selectedOption.value);
  };

  removeEventKey = (key, updateState) => {
    // delete the account stored
    PlannerUtils().deleteStorageItem('event' + key);

    // remove from array
    const events = Utils().removeNumericKey(Array.isArray(this.state.events) ? [...this.state.events] : [], key);

    // set state
    if (updateState) {
      this.setState({ events: events });
    }
  };

  removeEvent = async (e) => {
    const key = e.currentTarget.dataset.id;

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

    const confirmed = await requestConfirmation({
      title: 'Delete event?',
      message: `Permanently delete “${str}”?`,
      confirmLabel: 'Delete event',
    });
    if (!confirmed) return;
    this.removeEventKey(key, true);
  };

  removeAll = async () => {
    const events = Array.isArray(this.state.events) ? this.state.events : [];
    const confirmed = await requestConfirmation({
      title: 'Delete all events?',
      message: `Permanently delete all ${events.length} events?`,
      confirmLabel: 'Delete all events',
    });
    if (!confirmed) return;
    for (const element of events) {
      const evt = element;
      this.removeEventKey(evt, false);
    }
    // set state
    this.setState({ events: [] });
  };

  render() {
    const events = Array.isArray(this.state.events) ? this.state.events : [];
    const displayEvents = events.filter((eventKey) => {
      const eventData = parseStoredObject('event' + eventKey, INVALID_EVENT_WARNING);
      if (!eventData) {
        console.warn(MISSING_EVENT_WARNING + eventKey);
        return false;
      }

      if (this.state.event_filter_type && this.state.event_filter_type !== eventData.event_group) {
        return false;
      }

      if (
        this.state.account_filter &&
        Number.parseInt(this.state.account_filter) !== Number.parseInt(eventData.event_account_from) &&
        Number.parseInt(this.state.account_filter) !== Number.parseInt(eventData.event_account_to)
      ) {
        return false;
      }

      if (
        this.state.property_filter &&
        Number.parseInt(this.state.property_filter) !== Number.parseInt(eventData.event_property)
      ) {
        return false;
      }

      return true;
    });

    const columns = [];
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
        />,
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
                  {EVENT_GROUP_OPTIONS.map(({ value, label }) => (
                    <option key={value || 'blank'} value={value}>
                      {label}
                    </option>
                  ))}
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

            <div className={classes.quickAddFilter}>
              <label>
                Quick Add Event: &nbsp;
                <select aria-label="Quick Add Event" defaultValue="" onChange={this.quickAddEvent}>
                  <option value="">Choose an event</option>
                  {['account', 'property', 'target'].map((group) => (
                    <optgroup
                      key={group}
                      label={group === 'property' ? 'Property' : group[0].toUpperCase() + group.slice(1)}
                    >
                      {QUICK_ADD_EVENT_OPTIONS.filter((option) => option.group === group).map(({ value, label }) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </label>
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
                <button
                  data-id="close_button"
                  type="button"
                  aria-label="Close event types help"
                  onClick={PlannerUtils().closeHelp}
                >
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
            <button data-id="add_event_button" type="button" onClick={() => this.addEvent()}>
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
