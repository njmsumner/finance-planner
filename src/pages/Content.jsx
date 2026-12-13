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
      description: 'Add bank balances, savings amounts, loans and properties.',
    },
    {
      title: 'Set up your plan',
      description: 'Select time periods and give your plan a name and description.',
    },
    {
      title: 'Explore your reports',
      description:
        'View financial projections in a table and export reports as CSV or HTML.',
    },
    {
      title: 'Compare scenarios',
      description: 'Adjust assumptions and review scenario comparisons.',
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
            <p>{description}</p>
          </article>
        ))}
      </div>
    </div>
  );
}

export default Content;
