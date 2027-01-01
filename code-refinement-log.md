# Code Refinement Log

## 2026-12-22

- Refined `src/cli/plan-api.py` by separating argument parsing, documentation output, plan loading, bridge execution, and result serialization into focused functions. Added explicit handling for unreadable plan paths, invalid bridge JSON, missing bridge results, and empty output paths.
- Validation: `python -m unittest tests.cli.test_plan_bridge -v` (17 tests passed); Pylance Python syntax check passed.

- Refined `src/components/planner/Scenarios.jsx` `normalizeSavedPlan` by extracting saved collection, user, and result-data normalization helpers. Whitespace-only saved-plan names are now rejected, and malformed result data remains excluded.
- Validation: `npm test -- src/components/planner/Scenarios.test.jsx` (6 tests passed).

## 2026-12-26

- Refined `src/cli/plan-api.py` by separating field-path parsing and CSV serialization, reusing validated paths, and validating selected CSV rows before field extraction.
- Validation: `python -m unittest discover -s tests/cli -v` (21 tests passed).

## 2027-01-01

- Fixed `src/pages/HomePage.jsx` to derive the plan duration from `max_months` and `max_years` when the stored `total_months` is zero or otherwise invalid. Added a regression test for a saved 12-month plan with `total_months: 0`.
- Validation: `npm test -- src/pages/HomePage.test.jsx` (15 tests passed); `npm test` (277 tests passed); `npm run build` succeeded.
- Refined `src/pages/HomePage.jsx` by centralizing the storage key, extracting strict duration parsing, and rejecting malformed, fractional, or unsafe fallback durations.
- Validation: `npm test -- --run src/pages/HomePage.test.jsx` (17 tests passed); `npm run build` succeeded.
