function Content({ contentid }) {
  if (contentid !== 'home1') return null;

  return (
    <div>
      <p>
        <strong>Finance Planner</strong> enables you to predict your finances, based on your current rate of savings and mortgages.
      </p>
      <p>How to use Finance Planner</p>
      <ul>
        <li>Enter starting details for bank accounts, loans/payment plans and properties</li>
        <li>Create scheduled future cash transfers, remortgages, overpayments, settling a mortgage, buying/selling of property</li>
        <li>View a summary of financial outcome or view monthly figures as a table</li>
        <li>Download table of monthly figures to CSV/Excel</li>
        <li>Save and compare plans</li>
      </ul>
    </div>
  );
}

export default Content;
