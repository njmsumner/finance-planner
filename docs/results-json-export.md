# Calculated results JSON export

The **JSON** action next to CSV and HTML downloads a versioned machine-readable snapshot. The file is named `export_results_YYYY-MM-DD.json`, uses the `application/json` media type, and is UTF-8 JSON.

## Version 1 format

The root `format` is `finance-planner-results`; `version` is the integer `1`. Consumers should check both before interpreting the file. A future incompatible format will use a new version.

| Field | Meaning / unit |
|---|---|
| `units.currency`, `units.monetaryValues` | `GBP`; monetary fields are JSON numbers in pounds, not formatted strings. |
| `units.rates` | `percent`; rate values are percentage points (for example, `5` means 5%). |
| `units.dates` | `DD/MM/YYYY`, using the planner's `en-GB` display date. |
| `plan.name` | User-provided plan name, or `Results` if unset. |
| `plan.startDate`, `plan.endDate` | First and last calculated dates. |
| `status.state` | `success` when calculation has no failure message; otherwise `failed`. |
| `status.message` | Calculation failure message, or `null` on success. Failed calculations may still contain partial monthly results and a summary of the last calculated month. |
| `summary.months` | Number of month intervals from the first result (`month: 0`) to the last. |
| `summary.startTotal`, `summary.finalTotal` | Net worth at the first and last calculated month, in GBP. |
| `summary.cashGain`, `summary.equityGain`, `summary.netWorthGain` | Last-minus-first change in cash balance, property equity, and net worth, in GBP. |
| `summary.averageMonthlyGain` | Planner's average net-worth gain per interval, in GBP, integer-truncated to match the existing summary. Zero when there are no month intervals. |
| `monthlyResults` | One object per calculated month, including month zero even when the HTML table omits intermediate display rows. |
| `monthlyResults[].month`, `date` | Zero-based month index and calculated date. |
| `monthlyResults[].totals` | `cashBalance`, `debtBalance`, `propertyValue`, `propertyEquity`, `netWorth`, `monthlySavings`, `monthlyGain`, `balanceGrowth`, and `monthlyMortgageRepayment`, all in GBP. `netWorth` is cash balance + property equity - loan debt. |
| `monthlyResults[].accounts[]` | Account `id`, `name`, `balance` (GBP), `monthlySavings` (GBP), and `annualInterestRatePercent`. |
| `monthlyResults[].loans[]` | Loan `id`, `name`, `balance` (GBP), and `monthlyPayment` (GBP). Property mortgages are reported separately under properties. |
| `monthlyResults[].properties[]` | Property `id`, `name`, `value`, `mortgageBalance`, `monthlyPayment`, `equity`, `monthlyRent`, and `monthlyCost` (GBP), plus annual interest/appreciation rates and `loanToValuePercent`. |
| `monthlyResults[].messages[]` | Calculation/event messages with `type`, `text`, and display `date`; an `error` message can explain a failed status. |

A numeric value that cannot be represented is `null`; absent collections are empty arrays. Values are not rounded for display. The export is a snapshot of calculation output and does not include the full editable plan inputs.

Example:

```json
{
  "format": "finance-planner-results",
  "version": 1,
  "units": {
    "currency": "GBP",
    "monetaryValues": "GBP",
    "rates": "percent",
    "dates": "DD/MM/YYYY"
  },
  "plan": {
    "name": "Household plan",
    "startDate": "01/01/2025",
    "endDate": "01/02/2025"
  },
  "status": { "state": "success", "message": null },
  "summary": {
    "currency": "GBP",
    "months": 1,
    "startTotal": 1000,
    "finalTotal": 1100,
    "cashGain": 100,
    "equityGain": 0,
    "netWorthGain": 100,
    "averageMonthlyGain": 100
  },
  "monthlyResults": [
    {
      "month": 0,
      "date": "01/01/2025",
      "totals": {
        "cashBalance": 900,
        "debtBalance": 200,
        "propertyValue": 500,
        "propertyEquity": 300,
        "netWorth": 1000,
        "monthlySavings": 100,
        "monthlyGain": 100,
        "balanceGrowth": 0,
        "monthlyMortgageRepayment": 0
      },
      "accounts": [
        { "id": "1", "name": "Current", "balance": 900, "monthlySavings": 100, "annualInterestRatePercent": 2 }
      ],
      "loans": [
        { "id": "1", "name": "Loan", "balance": 200, "monthlyPayment": 50 }
      ],
      "properties": [
        { "id": "1", "name": "Home", "value": 500, "mortgageBalance": 200, "monthlyPayment": 0, "equity": 300, "annualInterestRatePercent": null, "annualAppreciationRatePercent": null, "monthlyRent": null, "monthlyCost": null, "loanToValuePercent": null }
      ],
      "messages": []
    },
    {
      "month": 1,
      "date": "01/02/2025",
      "totals": {
        "cashBalance": 1000,
        "debtBalance": 200,
        "propertyValue": 500,
        "propertyEquity": 300,
        "netWorth": 1100,
        "monthlySavings": 100,
        "monthlyGain": 100,
        "balanceGrowth": 0,
        "monthlyMortgageRepayment": 0
      },
      "accounts": [
        { "id": "1", "name": "Current", "balance": 1000, "monthlySavings": 100, "annualInterestRatePercent": 2 }
      ],
      "loans": [
        { "id": "1", "name": "Loan", "balance": 200, "monthlyPayment": 50 }
      ],
      "properties": [
        { "id": "1", "name": "Home", "value": 500, "mortgageBalance": 200, "monthlyPayment": 0, "equity": 300, "annualInterestRatePercent": null, "annualAppreciationRatePercent": null, "monthlyRent": null, "monthlyCost": null, "loanToValuePercent": null }
      ],
      "messages": []
    }
  ]
}
```