import argparse
import json
import subprocess
import sys
from pathlib import Path


CLI_DESCRIPTION = "Calculate results for one saved plan."
JSON_ENCODING = "utf-8"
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


def build_field_selection(fields):
    if not fields:
        raise FieldSelectionError(FIELD_PATH_ERROR)

    selection = {}
    for field in fields.split(","):
        path = [part.strip() for part in field.split(".")]
        if any(not part for part in path):
            raise FieldSelectionError(FIELD_PATH_ERROR)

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


def print_documentation(parser, args):
    if args.plan_pos is not None:
        parser.error("--readme and --schema cannot be used with a positional plan")
    if args.fields_pos is not None or args.output_pos is not None:
        parser.error("--fields and --output cannot be used with --readme or --schema")
    if args.fields_option is not None or args.output_option is not None:
        parser.error("--fields and --output cannot be used with --readme or --schema")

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
            parser.error(f"could not read plan file '{candidate_path}': {error}")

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
    fields = resolve_argument(parser, "fields", args.fields_option, args.fields_pos)
    output_path = resolve_argument(
        parser, "output", args.output_option, args.output_pos
    )
    if plan is None:
        parser.error(PLAN_REQUIRED_ERROR)
    if output_path is not None and not output_path.strip():
        parser.error("output path cannot be empty")

    plan_json = load_plan_json(parser, plan)
    result = run_calculation(parser, plan_json)
    if fields is not None:
        try:
            result = select_fields(result, build_field_selection(fields))
        except FieldSelectionError as error:
            parser.error(str(error))

    serialized_result = json.dumps(result, indent=2)
    if output_path is not None:
        try:
            Path(output_path).write_text(
                serialized_result + "\n",
                encoding=JSON_ENCODING,
            )
        except OSError as error:
            parser.error(f"could not write output file '{output_path}': {error}")
    else:
        print(serialized_result)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
