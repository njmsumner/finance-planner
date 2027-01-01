import { Link } from 'react-router-dom';
import Card from '../components/ui/Card';
import Version from '../components/ui/Version';
import { DateUtils } from '../utils/date-utils.js';
import classes from './HomePage.module.css';

const USER_STORAGE_KEY = 'user';
const WELCOME_HEADING = 'Welcome to Finance Planner';
const WELCOME_INTRO = 'Predict your finances based on your current balances, rate of savings, loans and mortgages.';

const ACTIONS = [
  {
    key: 'planner',
    heading: 'Planner',
    description: 'Enter your accounts, savings, loans and properties.',
    linkText: 'Open Planner',
    to: '/planner',
    icon: (
      <svg viewBox="0 0 24 24" width="36" height="36" aria-hidden="true" focusable="false" fill="currentColor">
        <path d="M3 5h18v2H3V5zm0 6h18v2H3v-2zm0 6h12v2H3v-2z" />
      </svg>
    ),
  },
  {
    key: 'events',
    heading: 'Events',
    description: 'Schedule payments, transfers, targets and property changes.',
    linkText: 'Open Events',
    to: '/planner?pane=events',
    icon: (
      <svg viewBox="0 0 24 24" width="36" height="36" aria-hidden="true" focusable="false" fill="currentColor">
        <path d="M7 2v2h10V2h2v2h1a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h1V2h2zm14 8H3v10h18V10zM3 8v2h18V8H3zm5 4h8v2H8v-2z" />
      </svg>
    ),
  },
  {
    key: 'results',
    heading: 'Results',
    description: 'Review your projected finances month by month.',
    linkText: 'Open Results',
    to: '/results',
    icon: (
      <svg viewBox="0 0 24 24" width="36" height="36" aria-hidden="true" focusable="false" fill="currentColor">
        <path d="M4 20h16v2H2V2h2v18zm3-3V9h3v8H7zm5 0V4h3v13h-3zm5 0v-6h3v6h-3z" />
      </svg>
    ),
  },
  {
    key: 'plans',
    heading: 'Plans',
    description: 'Save and compare alternative financial scenarios.',
    linkText: 'Open Plans',
    to: '/plans',
    icon: (
      <svg viewBox="0 0 24 24" width="36" height="36" aria-hidden="true" focusable="false" fill="currentColor">
        <path d="M6 2h9l5 5v15H6V2zm8 1.5V8h4.5L14 3.5zM8 11h8v2H8v-2zm0 4h8v2H8v-2z" />
      </svg>
    ),
  },
  {
    key: 'tools',
    heading: 'Tools',
    description: 'Use mortgage, amortization and accumulation calculators.',
    linkText: 'Open Tools',
    to: '/tools',
    icon: (
      <svg viewBox="0 0 24 24" width="36" height="36" aria-hidden="true" focusable="false" fill="currentColor">
        <path d="M21.7 18.3l-5.4-5.4a7 7 0 0 0 .7-3 7 7 0 1 0-7 7 7 7 0 0 0 3-.7l5.4 5.4 1.4-1.4zM4 10a6 6 0 1 1 12 0 6 6 0 0 1-12 0z" />
      </svg>
    ),
  },
  {
    key: 'continue',
    heading: 'Continue planning',
    description: 'Return to your current plan and keep working.',
    linkText: 'Continue planning',
    to: '/planner',
    icon: (
      <svg viewBox="0 0 24 24" width="36" height="36" aria-hidden="true" focusable="false" fill="currentColor">
        <path d="M12 4l-1.4 1.4L16.2 11H4v2h12.2l-5.6 5.6L12 20l8-8-8-8z" />
      </svg>
    ),
  },
];

function parseNonNegativeInteger(value) {
  if (typeof value === 'number') {
    return Number.isSafeInteger(value) && value >= 0 ? value : 0;
  }
  if (typeof value !== 'string' || !/^\d+$/.test(value.trim())) return 0;

  const parsedValue = Number(value.trim());
  return Number.isSafeInteger(parsedValue) ? parsedValue : 0;
}

function getCurrentPlan() {
  try {
    const storedUser = localStorage.getItem(USER_STORAGE_KEY);
    if (!storedUser) return null;
    const user = JSON.parse(storedUser);
    if (!user || typeof user !== 'object' || Array.isArray(user)) return null;
    if (typeof user.scenario_name !== 'string' || !user.scenario_name) return null;
    if (typeof user.startdate !== 'string' || !user.startdate) return null;

    let totalMonths = Number.isSafeInteger(user.total_months) && user.total_months > 0 ? user.total_months : 0;
    if (totalMonths === 0) {
      const maxMonths = parseNonNegativeInteger(user.max_months);
      const maxYears = parseNonNegativeInteger(user.max_years);
      totalMonths = Math.max(maxMonths, maxYears * 12);
    }
    if (!Number.isSafeInteger(totalMonths) || totalMonths <= 0) return null;

    const enddate = DateUtils().monthsFromDate(user.startdate, totalMonths);
    const enddateInput = DateUtils().formatDateFromString(enddate);

    return {
      scenario_name: user.scenario_name,
      startdate: user.startdate,
      enddate: enddateInput,
      totalMonths,
    };
  } catch {
    return null;
  }
}

function HomePage() {
  const currentPlan = getCurrentPlan();

  return (
    <>
      <section>
        <h1>{WELCOME_HEADING}</h1>
        <p>{WELCOME_INTRO}</p>
        {currentPlan ? (
          <p>
            Planning horizon for <strong>{currentPlan.scenario_name}</strong>: {currentPlan.startdate} to{' '}
            {currentPlan.enddate} ({currentPlan.totalMonths} months)
          </p>
        ) : (
          <>
            <p>
              <strong>No active plan</strong>
              <br />
              Start a new plan in the Planner to track your finances.
            </p>
            <p>
              Go to <Link to="/planner">Planner</Link> to set up your first plan.
            </p>
          </>
        )}
        <ul className={classes.actionGrid}>
          {ACTIONS.filter(({ key }) => key !== 'continue' || currentPlan !== null).map(
            ({ key, heading, description, linkText, to, icon }) => (
              <li key={key} className={classes.actionCard}>
                <div className={classes.actionIcon} aria-hidden="true">
                  {icon}
                </div>
                <h2>{heading}</h2>
                <p>{description}</p>
                <Link to={to}>{linkText}</Link>
              </li>
            ),
          )}
        </ul>
      </section>
      <Card>
        <div id="statusbar">
          <Version />
        </div>
      </Card>
      <div className="spacer_50" />
    </>
  );
}

export default HomePage;
