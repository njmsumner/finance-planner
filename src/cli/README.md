# Plan CLI API

`plan-api.py` runs the standalone plan calculator from the command line. It uses the Node.js bridge and prints the calculated result as JSON to standard output, or writes it to a file when `--output` is provided.

## Requirements

- Python 3

- Node.js available as `node` on `PATH`

## Usage

Run from the repository root:

```sh

python src/cli/plan-api.py [PLAN [FIELDS [OUTPUT]]]

python src/cli/plan-api.py [-p|--plan PLAN] [-f|--fields FIELDS] [-o|--output OUTPUT]

python src/cli/plan-api.py [-r|--readme | -s|--schema]

```

Use `-p` or `--plan` to calculate one saved plan. The plan can also be supplied as the first positional argument. Fields and output have short and long options (`-f`/`--fields` and `-o`/`--output`) and can instead be supplied as the second and third positional arguments. Do not provide the same value both positionally and as an option.

Use `-r` or `--readme` to print this README, or `-s` or `--schema` to print the plan input schema. These actions are mutually exclusive with a plan; they cannot be combined with `-p`/`--plan`, a positional plan, fields, or output arguments.

```sh

python src/cli/plan-api.py --readme

python src/cli/plan-api.py --schema

```

`plan-json-or-file` is either one saved-plan JSON object or a path to a JSON file containing one plan. The plan must include a non-empty `user.safe_name`; arrays of plans are not accepted. The JSON input and output formats are described in the [results JSON documentation](../../docs/results-json-export.md).

## Input schema

The machine-readable [saved-plan input schema](../../public/sample-json/plan-input.schema.json) documents the structure accepted by the calculator. It is JSON Schema Draft 2020-12 and describes one plan object, not an array. The [sample input](../../public/sample-json/sample-input.json) shows a complete example.

At the top level, `user` contains the plan metadata and ID lists, while each entity is a separate object named by its type and ID (`account1`, `loan1`, `property1`, `event1`, and so on). For example, `user.accounts: [1, 2]` selects the `account1` and `account2` objects. If an entity ID list is omitted, the calculator discovers records from their top-level keys. Event IDs in `user.events` must refer to corresponding `eventN` objects, and each event needs an `event_date` and a supported `event_type`.

`user.safe_name` is required and must be non-blank. `startdate`, `max_months`, and `max_years` are optional; the calculator defaults them to the next month, 12 months, and 5 years respectively. Numeric fields may be JSON numbers or numeric strings, matching the formats used by saved plans. The schema documents the supported event types and the fields each event type uses. Extra properties are allowed for compatibility with saved-plan metadata.

The CLI accepts the inline JSON text for one plan or a path to a JSON file. The schema is documentation and can be used by editors or external validators; the CLI does not currently run JSON Schema validation.

If `fields` is omitted, the complete versioned results object is returned. Otherwise, provide a comma-separated list of dotted field paths. Paths can continue through arrays; each array item is projected using the remaining path.

Use `--output <file>` to write the result as JSON to a UTF-8 file instead of standard output. If the output filename ends in `.csv`, `fields` must select one array of objects, such as `monthlyResults`; each array item becomes a CSV row. Dotted paths through the selected array become columns with the full paths as headers, and selected objects are flattened into columns recursively. Selected arrays are JSON-encoded in their cells. A full results object or selection of multiple top-level fields cannot be written as CSV.

For example:

```sh

python src/cli/plan-api.py tests/cli/fixtures/input_plan.json "summary,monthlyResults.date"

```

The equivalent option form is:

```sh

python src/cli/plan-api.py --plan tests/cli/fixtures/input_plan.json --fields "summary,monthlyResults.date"

```

To save the result to a file:

```sh

python src/cli/plan-api.py -p tests/cli/fixtures/input_plan.json -o results.json

```

To save one row per calculated month as CSV:

```sh

python src/cli/plan-api.py tests/cli/fixtures/input_plan.json --fields "monthlyResults.date,monthlyResults.totals.cashBalance" --output results.csv

```

Selecting an object such as `monthlyResults.totals` expands its properties into separate dotted columns rather than writing a JSON object in one cell:

```sh

python src/cli/plan-api.py tests/cli/fixtures/input_plan.json --fields "monthlyResults.date,monthlyResults.totals" --output results.csv

```

The result keeps the selected structure (the summary fields and monthly entries are abbreviated here):

```json
{
  "summary": {
    "months": 12
  },

  "monthlyResults": [{ "date": "01/01/2027" }, { "date": "01/02/2027" }]
}
```

Nested array paths can select fields from objects within each month:

```sh

python src/cli/plan-api.py tests/cli/fixtures/input_plan.json "monthlyResults.month,monthlyResults.totals.netWorth"

```

This returns one object per month with `month` and `totals.netWorth`. Unknown paths and invalid plans are reported to standard error and exit with a non-zero status.
