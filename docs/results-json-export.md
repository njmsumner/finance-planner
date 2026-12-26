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
| `summary.averageMonthlyGain` | Average net-worth gain per interval, in GBP, rounded to two decimal places. Zero when there are no month intervals. |
| `monthlyResults` | One object per calculated month, including month zero even when the HTML table omits intermediate display rows. |
| `monthlyResults[].month`, `date` | Zero-based month index and calculated date. |
| `monthlyResults[].totals` | `cashBalance`, `debtBalance`, `propertyValue`, `propertyEquity`, `netWorth`, `monthlySavings`, `monthlyGain`, `balanceGrowth`, and `monthlyMortgageRepayment`, all in GBP. `netWorth` is cash balance + property equity - loan debt. |
| `monthlyResults[].accounts[]` | Account `id`, `name`, `balance` (GBP), `monthlySavings` (GBP), and `annualInterestRatePercent`. |
| `monthlyResults[].loans[]` | Loan `id`, `name`, `balance` (GBP), and `monthlyPayment` (GBP). Property mortgages are reported separately under properties. |
| `monthlyResults[].properties[]` | Property `id`, `name`, `value`, `mortgageBalance`, `monthlyPayment`, `equity`, `monthlyRent`, and `monthlyCost` (GBP), plus annual interest/appreciation rates and `loanToValuePercent`. |
| `monthlyResults[].messages[]` | Calculation/event messages with `type`, `text`, and display `date`; an `error` message can explain a failed status. |

A numeric value that cannot be represented is `null`; absent collections are empty arrays. Monetary values are rounded to two decimal places (JSON numbers may omit trailing zeroes). The export is a snapshot of calculation output and does not include the full editable plan inputs.

## Standalone calculation API

The [plan calculator module](../src/plan/plan-calculator.js) exports `calculatePlan(input)`. It accepts either a saved-plan object or JSON text containing one plan in the same shape accepted by the Import page, and returns the version 1 results object described above. Arrays are not accepted: calculate each saved plan separately. The module does not read or write browser storage, render UI, or trigger downloads.

```js
import { calculatePlan } from './src/plan/plan-calculator.js';

const results = calculatePlan(savedPlanJson);
```

The input must include a non-empty `user.safe_name`. The saved plan's `user.startdate`, duration fields, entity ID lists, entity records, and event records drive the calculation; when dates or duration fields are absent, the planner's defaults are used. Invalid plan structure or non-numeric monetary, duration, or rate values throw an error.

`calculatePlanWithDetails(input, monthLimit)` is also exported for the planner UI. It returns the same results object under `results` plus raw monthly calculation data and display metadata; callers needing only the documented API should use `calculatePlan`.

### Python CLI wrapper and Node bridge

The [Python CLI wrapper](../src/cli/plan-api.py) accepts either a saved-plan JSON string or a path to a JSON file. The plan can be supplied as the first positional argument or with `-p`/`--plan`. An optional comma-separated field selector can be supplied second or with `-f`/`--fields`; dotted paths can continue through arrays, which are projected element by element. For example, `summary,monthlyResults.date` returns the summary and each month's date while retaining the `monthlyResults` array structure. A result can be written to a file using the third positional argument or `-o`/`--output`.

The wrapper's `-r`/`--readme` action prints its [CLI guide](../src/cli/README.md), and `-s`/`--schema` prints the [saved-plan input schema](../public/sample-json/plan-input.schema.json). These documentation actions cannot be combined with plan, field, or output arguments. The CLI guide documents the complete argument syntax and examples.

For example, from the repository root:

```sh
python src/cli/plan-api.py tests/cli/fixtures/input_plan.json "summary,monthlyResults.date"
```

Omit the field selector to return the complete results object. For example, this writes the selected result to a file:

```sh
python src/cli/plan-api.py --plan tests/cli/fixtures/input_plan.json --fields "summary,monthlyResults.date" --output results.json
```

For CSV output, use a `.csv` filename and select a single array of objects, such as the monthly results. Each monthly result becomes a row; dotted paths through that array become columns with the full paths as headers. Selected objects are flattened recursively into columns, while selected arrays are JSON-encoded in their cells. The full results object cannot be converted directly:

```sh
python src/cli/plan-api.py tests/cli/fixtures/input_plan.json --fields "monthlyResults.date,monthlyResults.totals.cashBalance" --output results.csv
```

The wrapper invokes the [Node bridge](../src/cli/plan-bridge.mjs), which accepts serialized saved-plan JSON as its first command-line argument and writes a JSON object with the results under `result` to standard output. Both scripts resolve the bridge relative to their own location, so the wrapper can be run from another working directory.

Invalid input is reported on standard error and exits with a non-zero status. A plan must include a non-empty `user.safe_name`; `{}` is not a valid plan.

The Python integration test reads the [sample input](../tests/cli/fixtures/input_plan.json), which includes two accounts, a loan, a property, and a cash-receipt event. It checks the three-month summary and calculated event output, exercises positional and option-based arguments, and saves the results to [output.json](../tests/cli/output.json). From the repository root, run it with:

```sh
python -m unittest discover -s tests/cli -v
```

This test requires Python 3 and Node.js. It is separate from the Vitest suite run by `npm test`.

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