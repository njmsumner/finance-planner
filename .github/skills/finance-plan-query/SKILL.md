---
name: finance-plan-query
description: Use when the user asks for calculations, projections, comparisons, or hypothetical scenarios based on their Finance Planner saved plan. Runs src/cli/plan-api.py and maintains private current-plan input and output JSON.
---

# Finance Plan Query

Use the Finance Planner CLI to answer questions from the user's saved plan. Report calculator results and assumptions, not financial advice or guaranteed lender outcomes.

## Plan state

The private state folder is `current-plan/` beside this `SKILL.md`:

- `current-plan/input.json` is the user's current saved plan.
- `current-plan/output.json` is the complete latest results JSON calculated from that plan.
- `current-plan/scenarios/` stores separate input and output JSON files for hypothetical scenarios.

These JSON files are git-ignored because they contain personal financial data. Do not commit them, copy them elsewhere, or include their full contents in a response.

If `input.json` does not exist, ask the user to provide a saved-plan JSON file or paste their plan. Do not treat `src/cli/sample-json/sample-input.json` or a test fixture as their current plan. Only replace `input.json` when the user provides a plan to use as their current plan or asks to update it. Preserve the existing plan when exploring hypothetical changes.

When accepting a new current plan:

1. Confirm it is one JSON object with a `user` object and non-blank `user.safe_name`; the API does not accept an array of plans.
2. Write it to a temporary file inside `current-plan/`, run the CLI against it, and write results to a separate temporary output file.
3. Replace `input.json` and `output.json` only after calculation succeeds. If validation or calculation fails, keep the previous current plan and report the CLI error.

## CLI use

Run commands from the repository root. Read `references/plan-api-readme.md`, `references/data-types.md`, `references/plan-input.schema.json`, and `references/results-json-export.md` when needed. These are reference snapshots; the current CLI's `--readme` and `--schema` output and the source files under `src/cli/` are authoritative if they differ.

Recalculate the complete results for the current plan before answering, keeping `output.json` complete rather than a field projection:

```powershell
python src\cli\plan-api.py --plan ".github\skills\finance-plan-query\current-plan\input.json" --output ".github\skills\finance-plan-query\current-plan\output.json"
```

The CLI also supports positional arguments and `-p`/`--plan`, `-f`/`--fields`, `-o`/`--output`, `-r`/`--readme`, and `-s`/`--schema`. Use the schema as guidance; the CLI does not itself run JSON Schema validation.

Check `output.json` before interpreting it:

- Confirm `format` is `finance-planner-results` and `version` is `1`.
- Check `status.state` and `status.message`. A failed calculation can still contain partial results; clearly report that and do not present partial values as a successful projection.
- Read exact values from `monthlyResults`; do not estimate results from input balances or calculate a substitute forecast by hand.
- Monetary values are GBP. `monthlyResults[].date` uses `DD/MM/YYYY`; each `month` is the interval index, and month `0` is the first result.
- For a calendar month, use the matching monthly result date and state the date used. For a year-end question, use the result point after December (usually the first of the following January) if present, and state that date. If the requested date is outside the calculated horizon, say so rather than extrapolating.
- For “next N months”, list the exact result dates included. Use the next available monthly results from the user's requested/current timeframe; ask if multiple reasonable ranges are possible.

## Interpreting common questions

- Cash in accounts: use `monthlyResults[].accounts[]` for individual balances and `monthlyResults[].totals.cashBalance` for the total.
- Property equity: use `monthlyResults[].properties[].equity` for each property and `monthlyResults[].totals.propertyEquity` for the total.
- Loans and mortgages are reported separately. Use `monthlyResults[].loans[].balance` for loans and `monthlyResults[].properties[].mortgageBalance` for property mortgages. Do not treat `totals.debtBalance` as mortgage debt; property mortgage principal is reflected in property equity. If “outstanding debt” is ambiguous, show the loan and mortgage amounts separately.
- For “better off”, compare the scenario and baseline `monthlyResults[].totals.netWorth` at the same result date, and report the difference with the cash and debt/equity changes that explain it.

## Hypothetical events

Never edit the baseline input for a what-if question. Copy it to a uniquely named pair under `current-plan/scenarios/`, run the CLI on the scenario input, and keep the baseline `input.json` and `output.json` unchanged.

For a one-time mortgage overpayment, use the `overpayment` event type. It deducts the event amount from `event_account_from` and reduces the selected `event_property` mortgage principal on `event_date`. Add a unique numeric event ID to `user.events` and create the matching top-level `eventN` object. Confirm the plan has a suitable funding account, an owned property with enough remaining mortgage principal, and a horizon covering both the event and comparison date. If there are multiple candidate accounts or properties, ask which to use. Check the scenario result status and event messages before comparing it with baseline.

Example scenario event shape:

```json
{
  "event_num": 2,
  "enabled": true,
  "event_name": "One-time mortgage overpayment",
  "event_date": "2027-01-01",
  "event_group": "property",
  "event_type": "overpayment",
  "event_account_from": "1",
  "event_property": "1",
  "event_amount": "10000"
}
```

Use the actual account and property IDs from the current plan. Keep existing event records and IDs intact, append the new ID to `user.events`, and never overwrite an existing `eventN`.

## Answer format

Answer directly with the requested value or a compact table. Include the exact result date, GBP units, whether values are per-account or totals, and any material assumption or calculation-status warning. For scenarios, show baseline, scenario, and difference at the same date.
