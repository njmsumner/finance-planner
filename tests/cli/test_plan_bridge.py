import csv
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


class PlanApiTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        test_dir = Path(__file__).resolve().parent
        project_root = test_dir.parents[1]
        input_path = test_dir / "fixtures" / "input_plan.json"
        api_path = project_root / "src" / "cli" / "plan-api.py"

        proc = subprocess.run(
            [sys.executable, str(api_path), str(input_path)],
            capture_output=True,
            text=True,
            check=True,
            cwd=test_dir,
        )
        cls.result = json.loads(proc.stdout)
        cls.output_path = test_dir / "output.json"
        cls.output_path.write_text(
            json.dumps(cls.result, indent=2) + "\n",
            encoding="utf-8",
        )

    def test_returns_versioned_results_json(self):
        self.assertEqual(self.result["format"], "finance-planner-results")
        self.assertEqual(self.result["version"], 1)

    def test_calculates_expected_plan_summary(self):
        self.assertEqual(self.result["plan"]["name"], "Example Plan")
        self.assertEqual(self.result["status"], {"state": "success", "message": None})
        self.assertEqual(self.result["summary"]["months"], 3)
        self.assertEqual(self.result["summary"]["startTotal"], 104800)
        self.assertEqual(self.result["summary"]["finalTotal"], 110269)

    def test_includes_monthly_results(self):
        monthly_results = self.result["monthlyResults"]

        self.assertEqual(len(monthly_results), 4)
        self.assertEqual(monthly_results[0]["month"], 0)
        self.assertEqual(monthly_results[-1]["month"], 3)
        self.assertEqual(monthly_results[-1]["totals"]["netWorth"], 110269)

    def test_applies_fixture_event_to_monthly_results(self):
        first_month_with_event = self.result["monthlyResults"][1]

        self.assertEqual(first_month_with_event["accounts"][0]["balance"], 3550)
        self.assertIn(
            {
                "type": "event",
                "text": "Received Current Account £2,400",
                "date": "01/01/2027",
            },
            first_month_with_event["messages"],
        )

    def test_saves_output_json(self):
        saved_result = json.loads(self.output_path.read_text(encoding="utf-8"))
        self.assertEqual(saved_result, self.result)

    def test_writes_result_to_output_file(self):
        project_root = Path(__file__).resolve().parents[2]
        api_path = project_root / "src" / "cli" / "plan-api.py"
        input_path = Path(__file__).resolve().parent / "fixtures" / "input_plan.json"
        with tempfile.TemporaryDirectory() as output_dir:
            output_path = Path(output_dir) / "cli result.json"
            proc = subprocess.run(
                [
                    sys.executable,
                    str(api_path),
                    str(input_path),
                    "--output",
                    str(output_path),
                ],
                capture_output=True,
                text=True,
                check=True,
                cwd=Path(__file__).resolve().parent,
            )

            self.assertEqual(proc.stdout, "")
            self.assertEqual(
                json.loads(output_path.read_text(encoding="utf-8")),
                self.result,
            )

    def test_writes_selected_monthly_results_to_csv(self):
        project_root = Path(__file__).resolve().parents[2]
        api_path = project_root / "src" / "cli" / "plan-api.py"
        input_path = Path(__file__).resolve().parent / "fixtures" / "input_plan.json"
        with tempfile.TemporaryDirectory() as output_dir:
            output_path = Path(output_dir) / "monthly-results.csv"
            subprocess.run(
                [
                    sys.executable,
                    str(api_path),
                    str(input_path),
                    "--fields",
                    "monthlyResults.date,monthlyResults.totals.cashBalance",
                    "--output",
                    str(output_path),
                ],
                capture_output=True,
                text=True,
                check=True,
                cwd=Path(__file__).resolve().parent,
            )

            with output_path.open(encoding="utf-8", newline="") as output_file:
                contents = output_file.read()
            lines = contents.splitlines()
            rows = list(csv.DictReader(lines))

            self.assertEqual(len(lines), 5)
            self.assertTrue(all(lines))
            self.assertNotIn("\r\r\n", contents)
            self.assertEqual(
                lines[0],
                "monthlyResults.date,monthlyResults.totals.cashBalance",
            )
            self.assertEqual(len(rows), 4)
            self.assertEqual(
                [
                    row["monthlyResults.totals.cashBalance"]
                    for row in rows
                ],
                ["6000", "8812", "9226", "9640"],
            )
            self.assertEqual(rows[0]["monthlyResults.date"], "01/01/2027")
            self.assertEqual(rows[-1]["monthlyResults.date"], "01/04/2027")

    def test_flattens_selected_objects_into_csv_columns(self):
        project_root = Path(__file__).resolve().parents[2]
        api_path = project_root / "src" / "cli" / "plan-api.py"
        input_path = Path(__file__).resolve().parent / "fixtures" / "input_plan.json"
        with tempfile.TemporaryDirectory() as output_dir:
            output_path = Path(output_dir) / "monthly-totals.csv"
            subprocess.run(
                [
                    sys.executable,
                    str(api_path),
                    str(input_path),
                    "--fields",
                    "monthlyResults.date,monthlyResults.totals",
                    "--output",
                    str(output_path),
                ],
                capture_output=True,
                text=True,
                check=True,
                cwd=Path(__file__).resolve().parent,
            )

            with output_path.open(encoding="utf-8", newline="") as output_file:
                rows = list(csv.DictReader(output_file))

            self.assertEqual(len(rows), 4)
            self.assertIn("monthlyResults.totals.cashBalance", rows[0])
            self.assertIn("monthlyResults.totals.netWorth", rows[0])
            self.assertNotIn("monthlyResults.totals", rows[0])
            self.assertEqual(
                [row["monthlyResults.totals.cashBalance"] for row in rows],
                ["6000", "8812", "9226", "9640"],
            )

    def test_requires_selected_list_for_csv_output(self):
        project_root = Path(__file__).resolve().parents[2]
        api_path = project_root / "src" / "cli" / "plan-api.py"
        input_path = Path(__file__).resolve().parent / "fixtures" / "input_plan.json"
        with tempfile.TemporaryDirectory() as output_dir:
            output_path = Path(output_dir) / "results.csv"
            proc = subprocess.run(
                [
                    sys.executable,
                    str(api_path),
                    str(input_path),
                    "--output",
                    str(output_path),
                ],
                capture_output=True,
                text=True,
                cwd=Path(__file__).resolve().parent,
            )

            self.assertNotEqual(proc.returncode, 0)
            self.assertIn(
                "cannot convert result to CSV; expected a selected list of dictionaries",
                proc.stderr,
            )
            self.assertFalse(output_path.exists())

    def test_accepts_short_and_long_options_for_all_arguments(self):
        project_root = Path(__file__).resolve().parents[2]
        api_path = project_root / "src" / "cli" / "plan-api.py"
        input_path = Path(__file__).resolve().parent / "fixtures" / "input_plan.json"
        with tempfile.TemporaryDirectory() as output_dir:
            for index, options in enumerate(
                [
                    ("-p", "-f", "-o"),
                    ("--plan", "--fields", "--output"),
                ]
            ):
                output_path = Path(output_dir) / f"result-{index}.json"
                proc = subprocess.run(
                    [
                        sys.executable,
                        str(api_path),
                        options[0],
                        str(input_path),
                        options[1],
                        "summary.months",
                        options[2],
                        str(output_path),
                    ],
                    capture_output=True,
                    text=True,
                    check=True,
                    cwd=Path(__file__).resolve().parent,
                )

                self.assertEqual(proc.stdout, "")
                self.assertEqual(
                    json.loads(output_path.read_text(encoding="utf-8")),
                    {"summary": {"months": 3}},
                )

    def test_accepts_positional_arguments_for_all_values(self):
        project_root = Path(__file__).resolve().parents[2]
        api_path = project_root / "src" / "cli" / "plan-api.py"
        input_path = Path(__file__).resolve().parent / "fixtures" / "input_plan.json"
        with tempfile.TemporaryDirectory() as output_dir:
            output_path = Path(output_dir) / "selected.json"
            proc = subprocess.run(
                [
                    sys.executable,
                    str(api_path),
                    str(input_path),
                    "summary.months",
                    str(output_path),
                ],
                capture_output=True,
                text=True,
                check=True,
                cwd=Path(__file__).resolve().parent,
            )

            self.assertEqual(proc.stdout, "")
            self.assertEqual(
                json.loads(output_path.read_text(encoding="utf-8")),
                {"summary": {"months": 3}},
            )

    def test_rejects_duplicate_positional_and_option_values(self):
        project_root = Path(__file__).resolve().parents[2]
        api_path = project_root / "src" / "cli" / "plan-api.py"
        input_path = Path(__file__).resolve().parent / "fixtures" / "input_plan.json"
        proc = subprocess.run(
            [
                sys.executable,
                str(api_path),
                str(input_path),
                "--plan",
                str(input_path),
            ],
            capture_output=True,
            text=True,
            cwd=Path(__file__).resolve().parent,
        )

        self.assertNotEqual(proc.returncode, 0)
        self.assertIn("plan must be provided either as an option or positionally", proc.stderr)

    def test_readme_option_prints_cli_readme(self):
        project_root = Path(__file__).resolve().parents[2]
        api_path = project_root / "src" / "cli" / "plan-api.py"
        readme_path = project_root / "src" / "cli" / "README.md"
        proc = subprocess.run(
            [sys.executable, str(api_path), "--readme"],
            capture_output=True,
            text=True,
            check=True,
            cwd=Path(__file__).resolve().parent,
        )

        self.assertEqual(proc.stdout, readme_path.read_text(encoding="utf-8"))

    def test_schema_option_prints_plan_input_schema(self):
        project_root = Path(__file__).resolve().parents[2]
        api_path = project_root / "src" / "cli" / "plan-api.py"
        schema_path = project_root / "public" / "sample-json" / "plan-input.schema.json"
        proc = subprocess.run(
            [sys.executable, str(api_path), "--schema"],
            capture_output=True,
            text=True,
            check=True,
            cwd=Path(__file__).resolve().parent,
        )

        self.assertEqual(
            json.loads(proc.stdout),
            json.loads(schema_path.read_text(encoding="utf-8")),
        )

    def test_rejects_readme_action_with_positional_plan(self):
        project_root = Path(__file__).resolve().parents[2]
        api_path = project_root / "src" / "cli" / "plan-api.py"
        input_path = Path(__file__).resolve().parent / "fixtures" / "input_plan.json"
        proc = subprocess.run(
            [sys.executable, str(api_path), str(input_path), "--readme"],
            capture_output=True,
            text=True,
            cwd=Path(__file__).resolve().parent,
        )

        self.assertNotEqual(proc.returncode, 0)
        self.assertIn("--readme and --schema cannot be used with a positional plan", proc.stderr)

    def test_reports_directory_input_without_python_traceback(self):
        project_root = Path(__file__).resolve().parents[2]
        api_path = project_root / "src" / "cli" / "plan-api.py"
        proc = subprocess.run(
            [sys.executable, str(api_path), str(Path(__file__).resolve().parent)],
            capture_output=True,
            text=True,
            cwd=Path(__file__).resolve().parent,
        )

        self.assertNotEqual(proc.returncode, 0)
        self.assertIn("could not read plan file", proc.stderr)
        self.assertNotIn("Traceback", proc.stderr)

    def test_rejects_empty_output_path(self):
        project_root = Path(__file__).resolve().parents[2]
        api_path = project_root / "src" / "cli" / "plan-api.py"
        input_path = Path(__file__).resolve().parent / "fixtures" / "input_plan.json"
        proc = subprocess.run(
            [sys.executable, str(api_path), str(input_path), "--output", ""],
            capture_output=True,
            text=True,
            cwd=Path(__file__).resolve().parent,
        )

        self.assertNotEqual(proc.returncode, 0)
        self.assertIn("output path cannot be empty", proc.stderr)
        self.assertEqual(proc.stdout, "")

    def test_selects_dotted_fields_from_monthly_results(self):
        project_root = Path(__file__).resolve().parents[2]
        api_path = project_root / "src" / "cli" / "plan-api.py"
        input_path = Path(__file__).resolve().parent / "fixtures" / "input_plan.json"
        proc = subprocess.run(
            [sys.executable, str(api_path), str(input_path), "summary, monthlyResults.date"],
            capture_output=True,
            text=True,
            check=True,
            cwd=Path(__file__).resolve().parent,
        )
        selected = json.loads(proc.stdout)

        self.assertEqual(set(selected), {"summary", "monthlyResults"})
        self.assertEqual(selected["summary"]["months"], 3)
        self.assertEqual(
            selected["monthlyResults"][0],
            {"date": "01/01/2027"},
        )
        self.assertEqual(
            selected["monthlyResults"][-1],
            {"date": "01/04/2027"},
        )

    def test_rejects_unknown_result_fields(self):
        project_root = Path(__file__).resolve().parents[2]
        api_path = project_root / "src" / "cli" / "plan-api.py"
        input_path = Path(__file__).resolve().parent / "fixtures" / "input_plan.json"
        proc = subprocess.run(
            [sys.executable, str(api_path), str(input_path), "monthlyResults.notAField"],
            capture_output=True,
            text=True,
            cwd=Path(__file__).resolve().parent,
        )

        self.assertNotEqual(proc.returncode, 0)
        self.assertIn("Unknown result field: monthlyResults.notAField", proc.stderr)

    def test_reports_invalid_plan_input_without_python_traceback(self):
        project_root = Path(__file__).resolve().parents[2]
        api_path = project_root / "src" / "cli" / "plan-api.py"
        proc = subprocess.run(
            [sys.executable, str(api_path), "{}"],
            capture_output=True,
            text=True,
            cwd=Path(__file__).resolve().parent,
        )

        self.assertNotEqual(proc.returncode, 0)
        self.assertIn("A plan object with a user object is required.", proc.stderr)
        self.assertNotIn("CalledProcessError", proc.stderr)

    def test_rejects_non_json_file_before_calling_node(self):
        project_root = Path(__file__).resolve().parents[2]
        api_path = project_root / "src" / "cli" / "plan-api.py"
        proc = subprocess.run(
            [sys.executable, str(api_path), str(api_path)],
            capture_output=True,
            text=True,
            cwd=Path(__file__).resolve().parent,
        )

        self.assertNotEqual(proc.returncode, 0)
        self.assertIn(f"file '{api_path}' must contain valid JSON", proc.stderr)
        self.assertNotIn("Unexpected token", proc.stderr)
        self.assertNotIn("SyntaxError", proc.stderr)


if __name__ == "__main__":
    unittest.main()
