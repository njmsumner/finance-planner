import classes from '../components/planner/Planner.module.css';
import Card from '../components/ui/Card';
import { PlannerUtils } from '../utils/planner-utils.js';
import { exportStoredResults } from '../utils/results-export.js';
import { Utils } from '../utils/utils.js';

const STORAGE_KEYS = {
  resultsHtml: 'results_html',
  dataEnd: 'data_end',
};
const RESULTS_NOT_CALCULATED = 'Results not calculated';
const READY_STATUS = 'Ready';
const SUCCESS_STATUS = 'Success';
const FAILED_STATUS_PREFIX = 'Failed: ';
const STATUS_UNAVAILABLE = 'Failed: Results status unavailable';
const HIDDEN_CLASS_NAME = 'hide';
const PLANNER_MENU_ID = 'menu_planner';
const INVALID_RESULTS_STATUS_WARNING = 'Calculation result status is missing or invalid.';
const INVALID_RESULTS_JSON_WARNING = 'Could not parse calculation result status.';
const MISSING_PLANNER_MENU_WARNING = 'Could not find the planner menu item.';

function getResultsStatus(dataEndJson) {
  if (typeof dataEndJson !== 'string' || dataEndJson.length === 0) {
    console.warn(INVALID_RESULTS_STATUS_WARNING);
    return STATUS_UNAVAILABLE;
  }

  let dataEnd;
  try {
    dataEnd = JSON.parse(dataEndJson);
  } catch (error) {
    console.warn(INVALID_RESULTS_JSON_WARNING, error);
    return STATUS_UNAVAILABLE;
  }

  if (!dataEnd || typeof dataEnd !== 'object' || Array.isArray(dataEnd) || typeof dataEnd.failedMsg !== 'string') {
    console.warn(INVALID_RESULTS_STATUS_WARNING);
    return STATUS_UNAVAILABLE;
  }

  return dataEnd.failedMsg === '' ? SUCCESS_STATUS : FAILED_STATUS_PREFIX + dataEnd.failedMsg;
}

function ResultsPage() {
  const resultsHtml = localStorage.getItem(STORAGE_KEYS.resultsHtml);
  const hasResults = Boolean(resultsHtml);
  const html = hasResults ? resultsHtml : RESULTS_NOT_CALCULATED;
  const statusText = hasResults ? getResultsStatus(localStorage.getItem(STORAGE_KEYS.dataEnd)) : READY_STATUS;
  const isFailure = statusText.startsWith(FAILED_STATUS_PREFIX);
  const statusClassName = hasResults ? '' : HIDDEN_CLASS_NAME;
  const scenarioName = PlannerUtils().getPlanName();

  function gotoPlanner() {
    const plannerMenu = document.getElementById(PLANNER_MENU_ID);
    if (!plannerMenu) {
      console.warn(MISSING_PLANNER_MENU_WARNING);
      return;
    }
    plannerMenu.click();
  }

  return (
    <div>
      <section id='results_section'>
        <h1>{scenarioName}</h1>
        <Card>
          <div className='panelWide'>
            <div id='results' className={classes.article} dangerouslySetInnerHTML={{ __html: html }} />

            <div className='spacer_50'></div>
            <div className={classes.actions}>
              <button type='button' onClick={gotoPlanner}>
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

      <div className={statusClassName}>
        <Card>
          <div id='statusbar' role={isFailure ? 'alert' : 'status'} aria-live={isFailure ? 'assertive' : 'polite'}>
            {statusText}
          </div>
        </Card>
      </div>

      <div className='spacer_50'></div>
    </div>
  );
}

export default ResultsPage;
