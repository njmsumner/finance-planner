import classes from './Content.module.css';

const HOME_CONTENT_ID = 'home1';
const HOME_CONTENT = {
  productName: 'Predict your finances',
  description:
    'based on your current balances, rate of savings, loans and mortgages.',
  instructionsHeading: 'How to use Finance Planner',
  steps: [
    {
      title: 'Enter your finances',
      description: (
        <>
          <p>Enter details of your starting circumstances:</p>
          <ul>
            <li>Bank balances.</li>
            <li>Savings/ISA amounts - current balances and interest rates.</li>
            <li>Loans - amount, interest rate, monthly payment.</li>
            <li>Properties - value, mortgage amount and interest rate, monthly payment.</li>
            <li>Other Incomes/Pensions</li>
          </ul>
        </>
      ),
    },
    {
      title: 'Set up your plan',
      description: (
        <>
        <p>Enter plan name, description, planning period and events:</p>
          <ul>
            <li>Select your planning period, then give your plan a name and description.</li>
            <li>Schedule account events such as payments, receipts, transfers and savings changes.</li>
            <li>Loan payment events such as starting a payment plan.</li>
            <li>Mortgage events such as remortgaging, overpayments and settling a mortgage.</li>
            <li>A target event shows whether your projection reaches a chosen total or balance, or has a property owned outright.</li>
          </ul>
        </>
      ),
    },
    {
      title: 'Explore your reports',
      description: (
        <ul>
            <li>View financial projections in a monthly or annual table</li>
            <li>Export reports as CSV or HTML.</li>
        </ul> 
      ),
    },
    {
      title: 'Compare scenarios',
      description: (
        <ul>
            <li>Adjust assumptions</li>
            <li>Review scenario comparisons.</li>
        </ul>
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
