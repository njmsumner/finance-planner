import React from 'react';
import { DateUtils } from '../../utils/date-utils.js';
import { PlannerUtils } from '../../utils/planner-utils.js';
import { clearSavedPlans } from '../../utils/storage.js';
import { requestConfirmation } from '../../utils/confirmation.js';
import { Utils } from '../../utils/utils.js';
import classes from './Planner.module.css';

const DEFAULT_SORT_ORDER = 'scenario_name';
const SAVED_PLAN_PREFIX = 'cfg_';
const INVALID_SAVED_PLAN_WARNING = 'Could not load saved plan: ';
const SAVED_PLAN_COLLECTIONS = [
  ['accounts', 'account'],
  ['loans', 'loan'],
  ['properties', 'property'],
  ['events', 'event'],
];
const SORT_FIELDS = {
  scenario_name: ['user.scenario_name', 'alpha'],
  startdate: ['user.startdate', 'date'],
  final_total: ['result_data.final_total', 'numeric-desc'],
  gain_total: ['result_data.gain_total', 'numeric-desc'],
  gain_month: ['result_data.gain_month', 'numeric-desc'],
};

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isValidReferences(plan, ids, prefix) {
  return ids.every((id) => {
    if (typeof id !== 'string' && typeof id !== 'number') return false;
    return isRecord(plan[prefix + id]);
  });
}

function getSavedEntityIds(plan, prefix) {
  const pattern = new RegExp(String.raw`^${prefix}(-?\d+)$`);
  return Object.keys(plan)
    .map((key) => new RegExp(pattern).exec(key)?.[1])
    .filter((id) => id !== undefined);
}

function normalizeSavedCollections(plan, user) {
  const normalizedCollections = {};
  for (const [field, prefix] of SAVED_PLAN_COLLECTIONS) {
    const ids = user[field] === undefined ? getSavedEntityIds(plan, prefix) : user[field];
    if (!Array.isArray(ids) || !isValidReferences(plan, ids, prefix)) return null;
    normalizedCollections[field] = ids;
  }
  return normalizedCollections;
}

function isValidResultData(resultData) {
  return (
    resultData === undefined ||
    resultData === null ||
    (isRecord(resultData) && isRecord(resultData.data_end) && typeof resultData.data_end.newDate === 'string')
  );
}

function normalizeDisplayValue(value) {
  return typeof value === 'string' || (typeof value === 'number' && Number.isFinite(value)) ? value : '0';
}

function normalizeSavedResultData(resultData) {
  if (resultData === undefined || resultData === null) return null;

  return {
    ...resultData,
    final_total: normalizeDisplayValue(resultData.final_total),
    gain_total: normalizeDisplayValue(resultData.gain_total),
    gain_month: normalizeDisplayValue(resultData.gain_month),
    months: normalizeDisplayValue(resultData.months),
    failedMsg: typeof resultData.failedMsg === 'string' ? resultData.failedMsg : '',
    data_end: {
      ...resultData.data_end,
      gain_month: normalizeDisplayValue(resultData.data_end.gain_month),
    },
  };
}

function normalizeSavedUser(user, normalizedCollections) {
  return {
    ...user,
    ...normalizedCollections,
    scenario_name: typeof user.scenario_name === 'string' ? user.scenario_name : '',
    startdate: typeof user.startdate === 'string' && user.startdate ? user.startdate : DateUtils().getNextMonth(),
    description: typeof user.description === 'string' ? user.description : '',
  };
}

function normalizeSavedPlan(plan) {
  if (!isRecord(plan) || !isRecord(plan.user)) return null;

  const { user } = plan;
  if (typeof user.safe_name !== 'string' || !user.safe_name.trim()) return null;

  const normalizedCollections = normalizeSavedCollections(plan, user);
  if (!normalizedCollections || !isValidResultData(plan.result_data)) return null;

  return {
    ...plan,
    user: normalizeSavedUser(user, normalizedCollections),
    result_data: normalizeSavedResultData(plan.result_data),
  };
}

function parseSavedPlan(key, rawValue) {
  let parsedPlan;
  try {
    parsedPlan = JSON.parse(rawValue);
  } catch (error) {
    console.warn(INVALID_SAVED_PLAN_WARNING + key, error);
    return null;
  }

  const plan = normalizeSavedPlan(parsedPlan);
  if (!plan) console.warn(INVALID_SAVED_PLAN_WARNING + key);
  return plan;
}

function getSavedPlanEntries() {
  return Object.keys(localStorage)
    .filter((key) => key.startsWith(SAVED_PLAN_PREFIX))
    .map((key) => ({
      key,
      plan: parseSavedPlan(key, localStorage.getItem(key)),
    }))
    .filter(({ plan }) => plan !== null);
}

function getSavedPlanBySafeName(safeName) {
  const key = SAVED_PLAN_PREFIX + safeName;
  const rawPlan = localStorage.getItem(key);
  return rawPlan === null ? null : parseSavedPlan(key, rawPlan);
}

function removeCalculatedResults(plan) {
  const planForExport = { ...plan };
  delete planForExport.result_data;
  return planForExport;
}

class Scenarios extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      plans: [],
      sortOrder: DEFAULT_SORT_ORDER,
    };
  }

  componentDidMount() {
    const storedSortOrder = localStorage.getItem('sortOrder');
    const sortOrder = Object.hasOwn(SORT_FIELDS, storedSortOrder) ? storedSortOrder : DEFAULT_SORT_ORDER;
    if (sortOrder !== this.state.sortOrder) this.setState({ sortOrder });
    this.loadPlansFromCfg(sortOrder);
  }

  componentDidUpdate(_prevProps, prevState) {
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
    const sortOrder = Object.hasOwn(SORT_FIELDS, e.target.value) ? e.target.value : DEFAULT_SORT_ORDER;
    this.loadPlansFromCfg(sortOrder);
    this.setState({ sortOrder });
  };

  loadPlansFromCfg = (sortBy) => {
    const storedUser = localStorage.getItem('user');
    let activeSafeName = '';
    if (storedUser !== null) {
      try {
        const user = JSON.parse(storedUser);
        if (isRecord(user) && typeof user.safe_name === 'string') activeSafeName = user.safe_name;
      } catch (error) {
        console.warn('Could not parse active plan settings.', error);
      }
    }

    const plans = getSavedPlanEntries().map(({ plan }, index) => this.loadPlanFromCfg(plan, index, activeSafeName));
    const sortField = SORT_FIELDS[sortBy] || SORT_FIELDS[DEFAULT_SORT_ORDER];
    Utils().sortObjectsByKey(plans, sortField[0], sortField[1]);

    this.setState({ plans });
  };

  loadPlanFromCfg = (obj, i, safe_name) => {
    const isActive = safe_name === obj.user.safe_name;
    const plan = {
      ...obj,
      key: i,
      activeClass: isActive ? 'active' : '',
      active: isActive,
    };

    plan.account_names = PlannerUtils().createNamesDesc(
      plan,
      plan.user.accounts,
      'account',
      'accounts',
      'account_name',
    );
    plan.loan_names = PlannerUtils().createNamesDesc(plan, plan.user.loans, 'loan', 'loans', 'loan_name');
    plan.property_names = PlannerUtils().createNamesDesc(
      plan,
      plan.user.properties,
      'property',
      'properties',
      'property_name',
    );

    const names_ary = [];
    if (plan.account_names.length > 0) names_ary.push(plan.account_names);
    if (plan.loan_names.length > 0) names_ary.push(plan.loan_names);
    if (plan.property_names.length > 0) names_ary.push(plan.property_names);
    plan.names = names_ary.join(', ');

    return plan;
  };

  import = () => {
    this.props.onImport();
  };

  exportAll = () => {
    const plans = getSavedPlanEntries().map(({ plan }) => removeCalculatedResults(plan));
    const json = JSON.stringify(plans, null, 2);
    Utils().triggerDownload('application/json', json, 'plans.json');
  };

  exportPlan = (event) => {
    event.stopPropagation();
    const safeName = event.currentTarget.dataset.id;
    const plan = getSavedPlanBySafeName(safeName);
    if (!plan) {
      console.warn('Could not find saved plan to export: ' + safeName);
      return;
    }

    Utils().triggerDownload(
      'application/json',
      JSON.stringify(removeCalculatedResults(plan), null, 2),
      safeName + '.json',
    );
  };

  removeAll = async () => {
    const confirmed = await requestConfirmation({
      title: 'Delete all saved plans?',
      message: 'This will permanently delete every saved plan.',
      confirmLabel: 'Delete all plans',
    });
    if (!confirmed) return;

    clearSavedPlans();
    this.setState({ plans: [] });
  };

  removePlan = async (e) => {
    const key = e.currentTarget.dataset.id;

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

    const confirmed = await requestConfirmation({
      title: 'Delete saved plan?',
      message: `Permanently delete “${scenario_name}”?`,
      confirmLabel: 'Delete plan',
    });
    if (!confirmed) return;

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

  newPlan = () => {
    PlannerUtils().cleanStorage();
    document.getElementById('menu_planner').click();
  };

  loadPlan = (e) => {
    let elem = e.target;
    if (elem === undefined) return;

    if (elem.tagName === 'BUTTON') {
      if (elem.dataset.action === 'del') {
        return;
      }
    }
    let id = elem.dataset.id;

    if (id === undefined) {
      elem = elem.parentElement;
      id = elem.dataset.id;
    }

    if (id !== undefined) {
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
    const rawConfig = localStorage.getItem(SAVED_PLAN_PREFIX + config_name);
    if (rawConfig === null) {
      console.warn('Could not find cfg: ' + config_name);
      return;
    }
    const jsonData = parseSavedPlan(SAVED_PLAN_PREFIX + config_name, rawConfig);
    if (!jsonData) return;

    PlannerUtils().cleanStorage();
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
            <button
              type="button"
              data-action="export"
              data-id={item.user.safe_name}
              aria-label={`Export plan ${item.user.scenario_name || item.user.safe_name}`}
              title="Export plan"
              onClick={this.exportPlan}
            >
              <svg
                className={classes.exportIcon}
                aria-hidden="true"
                focusable="false"
                width="18"
                height="18"
                viewBox="0 0 24 24"
              >
                <path
                  d="M12 3v12m0 0 4-4m-4 4-4-4M5 20h14"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="3"
                />
              </svg>
            </button>
            <button type="button" data-action="del" data-id={item.user.safe_name} onClick={this.removePlan}>
              {' '}
              X{' '}
            </button>
          </div>
          <h3>{item.user.scenario_name}</h3>
          {item.result_data ? (
            <>
              <p>
                {item.user.startdate} to {DateUtils().formatDateFromString(item.result_data.data_end.newDate)},{' '}
                {item.result_data.months} months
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
                Month Gain: {PlannerUtils().currency}
                {Utils().formatNumber(item.result_data.gain_month)}
                <br />
                Final Gain/Month: {PlannerUtils().currency}
                {Utils().formatNumber(item.result_data.data_end.gain_month)}
              </p>
            </>
          ) : (
            <>
              <p>Not calculated yet.</p>
              <p>
                {item.names}, {item.user.events.length} events
              </p>
            </>
          )}
          <p> {item.user.description}</p>
          {item.result_data?.failedMsg !== undefined && item.result_data.failedMsg !== '' && (
            <div className="error_message_container">
              <div className="error_message" role="alert" aria-live="assertive">
                {item.result_data.failedMsg}
              </div>
            </div>
          )}
          <div className="clearfix" />
        </div>,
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
