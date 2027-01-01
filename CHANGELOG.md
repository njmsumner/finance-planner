# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Added a first-load starter plan with current and savings accounts, a loan,
  and a property, while preserving existing saved plans.
- Added sample starting values to the mortgage, amortization, and accumulation
  calculators, including a one-time migration for previously blank inputs.
- Added a grouped Quick Add menu for creating account, property, and target
  events with the event type preselected.
- Added homepage action cards for Planner, Events, Results, Plans, and Tools,
  plus the current plan horizon and a Continue planning link when a valid plan
  is available.
- Added accessible confirmation dialogs for deleting saved plans, events,
  accounts, loans, and properties.
- Added a preview-first saved-plan import flow with sample JSON and validation
  for plan names, duplicates, and existing saved-plan keys.
- Added a standalone single-plan calculation API shared by the planner UI and
  Node CLI bridge. The Python wrapper supports positional and named plan,
  field-selection, and output arguments, and can print its CLI guide or the
  saved-plan input schema. Added a Python integration test for the API.
- Added CSV output to the Python CLI for selected result arrays, with dotted
  field columns and recursive flattening of selected objects.
- Added single-plan and all-plans JSON exports without cached `result_data`.
- Added versioned calculated-results JSON export alongside CSV and HTML, with
  documentation distinguishing result exports from saved-plan backups.
- Added a repeatable browser-automation state helper and demo-plan fixture,
  with cleanup that preserves unrelated local storage.
- Added a generated combined help page, including export guidance, and made
  the plan input schema and sample available as public static files. Published
  the agent guide from `public/llms.txt` as a static site resource.

### Changed

- Improved validation and recovery for saved planner data, accounts, loans,
  properties, events, plans, and calculator inputs.
- Converted the help popup to a modal dialog with keyboard dismissal and focus
  restoration. Improved handling of currency input, report URLs, and import or
  fetch errors.
- Expanded regression coverage for malformed data, invalid inputs, and date
  boundaries.

### Fixed

- Corrected Target Total events to check current net worth, including property equity
  and loan balances, rather than account balances alone.
- Corrected month-offset handling for invalid dates and non-integer values.
- Kept the current plan horizon visible when saved `total_months` is zero or
  invalid by deriving it from the configured month and year limits.
- Prevented invalid or incomplete saved data from disrupting planner and
  calculator workflows.
- Showed account-removal validation inline when deleting the last account or
  an account referenced by events.
