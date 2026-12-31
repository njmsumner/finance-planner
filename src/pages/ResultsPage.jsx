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
const RESULTS_JSON_KEY = 'results_json';
const RESULTS_JSON_FORMAT = 'finance-planner-results';
const RESULTS_JSON_VERSION = 1;
const CURRENCY_FORMATTER = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' });

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function parseResultDate(value) {
  if (typeof value !== 'string') return null;
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value);
  if (!match) return null;

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const timestamp = Date.UTC(year, month - 1, day);
  const parsedDate = new Date(timestamp);
  if (
    !Number.isFinite(timestamp) ||
    parsedDate.getUTCFullYear() !== year ||
    parsedDate.getUTCMonth() !== month - 1 ||
    parsedDate.getUTCDate() !== day
  ) {
    return null;
  }

  return { year, timestamp };
}

function getYearEndResults() {
  const serializedResults = localStorage.getItem(RESULTS_JSON_KEY);
  if (serializedResults === null) return [];

  let results;
  try {
    results = JSON.parse(serializedResults);
  } catch {
    return [];
  }

  if (
    !isRecord(results) ||
    results.format !== RESULTS_JSON_FORMAT ||
    results.version !== RESULTS_JSON_VERSION ||
    !isRecord(results.status) ||
    results.status.state !== 'success' ||
    !Array.isArray(results.monthlyResults)
  ) {
    return [];
  }

  const resultsByYear = new Map();
  for (const monthlyResult of results.monthlyResults) {
    if (!isRecord(monthlyResult) || !isRecord(monthlyResult.totals)) continue;
    const date = parseResultDate(monthlyResult.date);
    if (!date || !Number.isFinite(monthlyResult.totals.netWorth)) continue;

    const current = resultsByYear.get(date.year);
    if (!current || date.timestamp >= current.timestamp) {
      resultsByYear.set(date.year, {
        year: date.year,
        timestamp: date.timestamp,
        cashBalance: monthlyResult.totals.cashBalance,
        debtBalance: monthlyResult.totals.debtBalance,
        propertyEquity: monthlyResult.totals.propertyEquity,
        netWorth: monthlyResult.totals.netWorth,
      });
    }
  }

  const annualResults = [...resultsByYear.values()].sort((left, right) => left.year - right.year);
  return annualResults.map((result, index) => {
    const previous = annualResults[index - 1];
    const hasPreviousYear = previous?.year === result.year - 1 && Number.isFinite(previous.netWorth);
    return {
      ...result,
      netWorthChange: hasPreviousYear ? result.netWorth - previous.netWorth : null,
    };
  });
}

function formatCurrency(value) {
  return Number.isFinite(value) ? CURRENCY_FORMATTER.format(value) : '—';
}

function YearOverYearComparison() {
  const yearlyResults = getYearEndResults();
  if (yearlyResults.length === 0) return null;

  return (
    <Card>
      <section className={classes.article} aria-labelledby="yearly-comparison-heading">
        <h2 id="yearly-comparison-heading">Year-over-year comparison</h2>
        <p>Uses the last available result in each calendar year; the first and final calendar years may be partial.</p>
        <table aria-label="Year-over-year comparison">
          <thead>
            <tr>
              <th scope="col">Year</th>
              <th scope="col">Cash balance</th>
              <th scope="col">Debt balance</th>
              <th scope="col">Property equity</th>
              <th scope="col">Net worth</th>
              <th scope="col">Net worth change vs previous year</th>
            </tr>
          </thead>
          <tbody>
            {yearlyResults.map((result) => (
              <tr key={result.year}>
                <th scope="row">{result.year}</th>
                <td>{formatCurrency(result.cashBalance)}</td>
                <td>{formatCurrency(result.debtBalance)}</td>
                <td>{formatCurrency(result.propertyEquity)}</td>
                <td>{formatCurrency(result.netWorth)}</td>
                <td>{formatCurrency(result.netWorthChange)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </Card>
  );
}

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
      <section id="results_section">
        <h1>{scenarioName}</h1>
        <Card>
          <div className="panelWide">
            <div id="results" className={classes.article} dangerouslySetInnerHTML={{ __html: html }} />

            <div className="spacer_50"></div>
            <div className={classes.actions}>
              <button type="button" onClick={gotoPlanner}>
                Edit
              </button>
              <button type="button" onClick={PlannerUtils().viewDetails}>
                Details
              </button>
              <button type="button" onClick={Utils().exportCsv}>
                CSV
              </button>
              <button type="button" onClick={exportStoredResults}>
                JSON
              </button>
              <button type="button" onClick={PlannerUtils().exportHtml}>
                HTML
              </button>
            </div>

            <div className="clearfix"></div>
          </div>
        </Card>
        <YearOverYearComparison />
      </section>

      <div className={statusClassName}>
        <Card>
          <div id="statusbar" role={isFailure ? 'alert' : 'status'} aria-live={isFailure ? 'assertive' : 'polite'}>
            {statusText}
          </div>
        </Card>
      </div>

      <div className="spacer_50"></div>
    </div>
  );
}

export default ResultsPage;
