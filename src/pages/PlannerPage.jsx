import React from 'react';
import classes from '../components/planner/Planner.module.css';
import PlannerAdvanced from '../components/planner/PlannerAdvanced';
import PlannerForm from '../components/planner/PlannerForm';
import Card from '../components/ui/Card';
import { DateUtils } from '../utils/date-utils.js';
import { PlannerUtils } from '../utils/planner-utils.js';
import { exportStoredResults } from '../utils/results-export.js';
import { Utils } from '../utils/utils.js';

const CURRENT_PLAN_STORAGE_KEY = 'current_plan';
const EDIT_PANE = 'edit';
const ADVANCED_PANE = 'advanced';
const RESULTS_PANE = 'results';
const MODIFIED_STATUS = 'Modified';
const SAVED_STATUS = 'Saved';
const SAVED_STATE_READ_WARNING = 'Could not read saved planner state; using the default state.';
const INVALID_MODIFIED_VALUE_WARNING = 'Planner modified state must be a boolean or null.';
const INVALID_RESULTS_WARNING = 'Planner results must be an HTML string.';
const SAVED_STATE_WRITE_WARNING = 'Could not save planner modified state.';

function readInitialModifiedState() {
  let serializedState;
  try {
    serializedState = localStorage.getItem(CURRENT_PLAN_STORAGE_KEY);
  } catch (error) {
    console.warn(SAVED_STATE_READ_WARNING, error);
    return false;
  }

  if (serializedState === null) return false;

  let savedState;
  try {
    savedState = JSON.parse(serializedState);
  } catch (error) {
    console.warn(SAVED_STATE_READ_WARNING, error);
    return false;
  }

  if (
    !savedState ||
    typeof savedState !== 'object' ||
    Array.isArray(savedState) ||
    typeof savedState.modified !== 'boolean'
  ) {
    console.warn(SAVED_STATE_READ_WARNING);
    return false;
  }

  return savedState.modified;
}

function saveModifiedState(modified) {
  try {
    localStorage.setItem(CURRENT_PLAN_STORAGE_KEY, JSON.stringify({ modified }));
  } catch (error) {
    console.warn(SAVED_STATE_WRITE_WARNING, error);
  }
}

class PlannerPage extends React.Component {
  modified = false;

  constructor(props) {
    super(props);
    const initialPane =
      new URLSearchParams(window.location.search).get('pane') === 'events' ? ADVANCED_PANE : EDIT_PANE;
    this.state = { active: initialPane, tbl: '' };
    this.modified = readInitialModifiedState();
  }

  togglePaneEdit = () => {
    this.setState({ active: EDIT_PANE });
  };

  togglePaneAdvanced = () => {
    this.setState({ active: ADVANCED_PANE });
  };

  togglePaneResults = (tbl) => {
    if (typeof tbl !== 'string') {
      console.warn(INVALID_RESULTS_WARNING);
      tbl = '';
    }
    this.setState({ active: RESULTS_PANE, tbl });
  };

  setModified = (bln) => {
    if (bln !== null && typeof bln !== 'boolean') {
      console.warn(INVALID_MODIFIED_VALUE_WARNING);
      return;
    }

    let dtStr = '';

    if (bln !== null) {
      this.modified = bln;
      if (!bln) {
        dtStr = ' at ' + DateUtils().formatDateTimeLocale(new Date());
      }
    }

    const statusTxt = this.modified ? MODIFIED_STATUS : SAVED_STATUS;
    PlannerUtils().setStatusText(statusTxt + dtStr);

    saveModifiedState(this.modified);
  };

  render() {
    const scenarioName = PlannerUtils().getPlanName();

    return (
      <div>
        {this.state.active === EDIT_PANE && (
          <section id='edit_section'>
            <PlannerForm
              togglePaneResults={this.togglePaneResults}
              togglePaneAdvanced={this.togglePaneAdvanced}
              setModified={this.setModified}
            />
          </section>
        )}

        {this.state.active === RESULTS_PANE && (
          <section id='results_section'>
            <h1>{scenarioName}</h1>
            <Card>
              <div className='panelWide'>
                <div
                  id='results'
                  className={classes.article}
                  role='region'
                  aria-label='Calculated plan results'
                  dangerouslySetInnerHTML={{ __html: this.state.tbl }}
                />

                <div className='spacer_50'></div>
                <div className={classes.actions}>
                  <button type='button' onClick={this.togglePaneEdit}>
                    Edit
                  </button>
                  <button type='button' onClick={PlannerUtils().viewDetails}>
                    Details
                  </button>
                  <button type='button' onClick={Utils().exportCsv}>
                    CSV
                  </button>
                  <button type='button' onClick={exportStoredResults}>
                    JSON
                  </button>
                  <button type='button' onClick={PlannerUtils().exportHtml}>
                    HTML
                  </button>
                </div>
                <div className='clearfix'></div>
              </div>
            </Card>
          </section>
        )}
        {this.state.active === ADVANCED_PANE && (
          <section id='advanced_section'>
            <h1>Plan Events</h1>
            <PlannerAdvanced togglePaneEdit={this.togglePaneEdit} setModified={this.setModified} />
          </section>
        )}
        <Card>
          <div id='statusbar' role='status' aria-live='polite'>
            Ready
          </div>
        </Card>
        <div className='spacer_50'></div>
      </div>
    );
  }
}

export default PlannerPage;
