import { Link } from 'react-router-dom';
import classes from './Content.module.css';

const HOME_CONTENT_ID = 'home1';
const HOME_CONTENT = {
  productName: 'Predict your finances',
  description: 'based on your current balances, rate of savings, loans and mortgages.',
  instructionsHeading: 'How to use Finance Planner',
  steps: [
    {
      title: 'Enter your finances',
      description: (
        <>
          <p>Enter details of your starting circumstances:</p>
          <ul>
            <li>Bank balances/Other Incomes.</li>
            <li>Savings/Pensions - current balances and interest rates.</li>
            <li>Loans - amount, interest rate, monthly payment.</li>
            <li>Properties - value, mortgages, interest rates, monthly payment.</li>
            <li>
              <Link to='/planner'>Go to Planner</Link>
            </li>
          </ul>
        </>
      ),
    },
    {
      title: 'Schedule events',
      description: (
        <>
          <p>Schedule events for your plan:</p>
          <ul>
            <li>Account events - payments, receipts, transfers and savings changes.</li>
            <li>Loan payment events - starting or paying off a payment plan.</li>
            <li>Mortgage events - remortgaging, overpayments and settling a mortgage.</li>
            <li>Target events - Set target goals for your balances or other financial metrics.</li>
          </ul>
        </>
      ),
    },
    {
      title: 'Explore your reports',
      description: (
        <>
          <p>Choose how far ahead to project, then see how your finances may change over time.</p>
          <ul>
            <li>
              Set the planning period in months or years, and add a plan name and description so you can find it later.
            </li>
            <li>Review your projected results month by month or year by year to spot changes in your finances.</li>
            <li>Export a copy in CSV or HTML format for later review.</li>
          </ul>
        </>
      ),
    },
    {
      title: 'Compare scenarios',
      description: (
        <>
          <p>
            Wondering how a different choice could affect your future? Try alternative assumptions and see how the
            results change.
          </p>
          <ul>
            <li>
              Change monthly savings, mortgage repayments or your planning period, then save each version as a separate
              plan.
            </li>
            <li>Compare projected totals and gains to see which approach best supports your goals.</li>
          </ul>
        </>
      ),
    },
  ],
};

function Content({ contentid }) {
  if (contentid !== HOME_CONTENT_ID) return null;

  return (
    <div>
      <p>
        <strong>{HOME_CONTENT.productName}</strong> {HOME_CONTENT.description}
      </p>
      <p>{HOME_CONTENT.instructionsHeading}</p>
      <div className={classes.steps}>
        {HOME_CONTENT.steps.map(({ title, description }) => (
          <article className={classes.step} key={title}>
            <h2>{title}</h2>
            <div>{description}</div>
          </article>
        ))}
      </div>
    </div>
  );
}

export default Content;
