import argparse
import csv
import io
import json
import subprocess
import sys

from pathlib import Path


CLI_DESCRIPTION = "Calculate results for one saved plan."
JSON_ENCODING = "utf-8"
CSV_EXTENSION = ".csv"
CSV_OUTPUT_ERROR = (
    "cannot convert result to CSV; expected a selected list of dictionaries"
)
README_PATH = Path(__file__).resolve().with_name("README.md")
SCHEMA_PATH = (
    Path(__file__).resolve().parents[2]
    / "public"
    / "sample-json"
    / "plan-input.schema.json"
)
BRIDGE_PATH = Path(__file__).resolve().with_name("plan-bridge.mjs")
FIELD_PATH_ERROR = "field paths must contain non-empty names separated by dots"
PLAN_REQUIRED_ERROR = (
    "a plan is required; provide -p/--plan or the first positional argument"
)


class FieldSelectionError(ValueError):
    pass


def create_parser():
    parser = argparse.ArgumentParser(description=CLI_DESCRIPTION)
    parser.add_argument(
        "plan_pos",
        nargs="?",
        metavar="PLAN",
        help="saved-plan JSON text or a path to a JSON file",
    )
    parser.add_argument(
        "fields_pos",
        nargs="?",
        metavar="FIELDS",
        help="comma-separated dotted result paths",
    )
    parser.add_argument(
        "output_pos",
        nargs="?",
        metavar="OUTPUT",
        help="file to write the result JSON to",
    )
    input_group = parser.add_mutually_exclusive_group()
    input_group.add_argument(
        "-p",
        "--plan",
        dest="plan_option",
        metavar="PLAN",
        help="saved-plan JSON text or a path to a JSON file",
    )
    input_group.add_argument(
        "-r",
        "--readme",
        action="store_true",
        help="print the CLI README and exit",
    )
    input_group.add_argument(
        "-s",
        "--schema",
        action="store_true",
        help="print the plan input JSON Schema and exit",
    )
    parser.add_argument(
        "-f",
        "--fields",
        dest="fields_option",
        metavar="FIELDS",
        help="comma-separated dotted result paths, including paths through arrays",
    )
    parser.add_argument(
        "-o",
        "--output",
        dest="output_option",
        metavar="OUTPUT",
        help="write the result as JSON to this file instead of standard output",
    )
    return parser


def resolve_argument(parser, name, option_value, positional_value):
    if option_value is not None and positional_value is not None:
        parser.error(
            f"{name} must be provided either as an option or positionally, not both"
        )
    return option_value if option_value is not None else positional_value


def build_field_selection(field_paths):
    selection = {}
    for path in field_paths:
        current = selection
        for index, key in enumerate(path):
            if key not in current:
                current[key] = None if index == len(path) - 1 else {}
            if current[key] is None:
                break
            if index == len(path) - 1:
                current[key] = None
            else:
                current = current[key]
    return selection


def parse_field_paths(fields):
    if not fields:
        raise FieldSelectionError(FIELD_PATH_ERROR)

    paths = []
    for field in fields.split(","):
        path = [part.strip() for part in field.split(".")]
        if any(not part for part in path):
            raise FieldSelectionError(FIELD_PATH_ERROR)
        paths.append(path)
    return paths


def select_fields(value, selection, parent_path=""):
    if selection is None:
        return value
    if isinstance(value, list):
        return [select_fields(item, selection, parent_path) for item in value]
    if not isinstance(value, dict):
        raise FieldSelectionError(
            f"Cannot select nested fields from non-object value at {parent_path or 'result'}."
        )

    selected = {}
    for key, child_selection in selection.items():
        field_path = f"{parent_path}.{key}" if parent_path else key
        if key not in value:
            raise FieldSelectionError(f"Unknown result field: {field_path}")
        selected[key] = select_fields(value[key], child_selection, field_path)
    return selected


def get_csv_field_value(value, path):
    if not path:
        return value
    if isinstance(value, list):
        return [get_csv_field_value(item, path) for item in value]
    return get_csv_field_value(value[path[0]], path[1:])


def flatten_csv_field(value, field_path):
    if isinstance(value, dict) and value:
        flattened = {}
        for key, nested_value in value.items():
            flattened.update(
                flatten_csv_field(nested_value, f"{field_path}.{key}")
            )
        return flattened
    return {field_path: value}


def serialize_csv(result, field_paths):
    csv_rows = result
    csv_fieldnames = None
    if isinstance(result, dict) and len(result) == 1:
        selected_key, selected_rows = next(iter(result.items()))
        if isinstance(selected_rows, list):
            if not all(isinstance(row, dict) for row in selected_rows):
                raise ValueError(CSV_OUTPUT_ERROR)
            csv_rows = selected_rows
            if field_paths and all(
                len(path) > 1 and path[0] == selected_key
                for path in field_paths
            ):
                csv_rows = []
                csv_fieldnames = []
                for row in selected_rows:
                    csv_row = {}
                    for path in field_paths:
                        fieldname = ".".join(path)
                        value = get_csv_field_value(row, path[1:])
                        csv_row.update(flatten_csv_field(value, fieldname))
                    for fieldname in csv_row:
                        if fieldname not in csv_fieldnames:
                            csv_fieldnames.append(fieldname)
                    csv_rows.append(csv_row)

    if (
        not isinstance(csv_rows, list)
        or not csv_rows
        or not all(isinstance(row, dict) for row in csv_rows)
    ):
        raise ValueError(CSV_OUTPUT_ERROR)

    if csv_fieldnames is None:
        csv_fieldnames = []
        for row in csv_rows:
            for fieldname in row:
                if fieldname not in csv_fieldnames:
                    csv_fieldnames.append(fieldname)

    output = io.StringIO(newline="")
    writer = csv.DictWriter(output, fieldnames=csv_fieldnames)
    writer.writeheader()
    writer.writerows(
        {
            key: json.dumps(value, ensure_ascii=False)
            if isinstance(value, (dict, list))
            else value
            for key, value in row.items()
        }
        for row in csv_rows
    )
    return output.getvalue()


def print_documentation(parser, args):
    if args.plan_pos is not None:
        parser.error(
            "--readme and --schema cannot be used with a positional plan")
    if args.fields_pos is not None or args.output_pos is not None:
        parser.error(
            "--fields and --output cannot be used with --readme or --schema")
    if args.fields_option is not None or args.output_option is not None:
        parser.error(
            "--fields and --output cannot be used with --readme or --schema")

    content_path = README_PATH if args.readme else SCHEMA_PATH
    try:
        sys.stdout.write(content_path.read_text(encoding=JSON_ENCODING))
    except OSError as error:
        parser.error(f"could not read '{content_path}': {error}")


def load_plan_json(parser, plan_argument):
    plan_json = plan_argument
    plan_path = None
    if not plan_json.lstrip().startswith(("{", "[")):
        candidate_path = Path(plan_json)
        try:
            plan_json = candidate_path.read_text(encoding=JSON_ENCODING)
            plan_path = candidate_path
        except FileNotFoundError:
            pass
        except OSError as error:
            parser.error(
                f"could not read plan file '{candidate_path}': {error}")

    try:
        json.loads(plan_json)
    except json.JSONDecodeError as error:
        source = f"file '{plan_path}'" if plan_path is not None else "input"
        parser.error(
            f"{source} must contain valid JSON: {error.msg} "
            f"(line {error.lineno}, column {error.colno})"
        )
    return plan_json


def run_calculation(parser, plan_json):
    try:
        proc = subprocess.run(
            ["node", str(BRIDGE_PATH), plan_json],
            capture_output=True,
            text=True,
        )
    except OSError as error:
        parser.error(f"could not run the Node.js plan calculator: {error}")

    if proc.returncode != 0:
        sys.stderr.write(proc.stderr)
        raise SystemExit(proc.returncode)

    try:
        data = json.loads(proc.stdout)
    except json.JSONDecodeError as error:
        parser.error(f"the plan calculator returned invalid JSON: {error.msg}")
    if not isinstance(data, dict) or "result" not in data:
        parser.error("the plan calculator returned JSON without a result")
    return data["result"]


def main(argv=None):
    parser = create_parser()
    args = parser.parse_args(argv)

    if args.readme or args.schema:
        print_documentation(parser, args)
        return 0

    plan = resolve_argument(parser, "plan", args.plan_option, args.plan_pos)
    fields = resolve_argument(
        parser, "fields", args.fields_option, args.fields_pos)
    output_path = resolve_argument(
        parser, "output", args.output_option, args.output_pos
    )
    if plan is None:
        parser.error(PLAN_REQUIRED_ERROR)
    if output_path is not None and not output_path.strip():
        parser.error("output path cannot be empty")

    plan_json = load_plan_json(parser, plan)
    result = run_calculation(parser, plan_json)
    field_paths = None
    if fields is not None:
        try:
            field_paths = parse_field_paths(fields)
            selection = build_field_selection(field_paths)
            result = select_fields(result, selection)
        except FieldSelectionError as error:
            parser.error(str(error))

    serialized_result = json.dumps(result, indent=2)
    if output_path is not None:
        output_path_contains_csv = output_path.lower().endswith(CSV_EXTENSION)
        if output_path_contains_csv:
            try:
                serialized_result = serialize_csv(result, field_paths)
            except ValueError as error:
                parser.error(str(error))

        try:
            if output_path_contains_csv:
                with Path(output_path).open(
                    "w",
                    encoding=JSON_ENCODING,
                    newline="",
                ) as output_file:
                    output_file.write(serialized_result)
            else:
                Path(output_path).write_text(
                    serialized_result + "\n",
                    encoding=JSON_ENCODING,
                )
        except OSError as error:
            parser.error(
                f"could not write output file '{output_path}': {error}")
    else:
        print(serialized_result)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
