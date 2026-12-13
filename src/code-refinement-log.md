# Code Refinement Log

## 2026-12-13 - `src/utils/date-utils.test.js`

- Refined repeated test setup and added boundary coverage for invalid dates and non-integer month offsets.
- Hardened `monthsFromDate` so numeric-looking values are not partially parsed into valid integer offsets.
- Validation: `npm test -- --run src\utils\date-utils.test.js` (10 tests passed).

## 2026-12-13 - `src/components/tools/ToolsPanel.jsx`

- Normalized saved shared data to the fields consumed by the calculators and replaced invalid values with safe defaults.
- Ignored malformed shared-data updates while preserving valid values.
- Validation: `npm test -- --run src\components\tools\ToolsPanel.test.jsx` (4 tests passed); `npm run build` (passed).

## 2026-12-13 - `src/components/ui/Popup.jsx`

- Scoped popup event handling to its own element refs instead of document-wide ID lookups.
- Ignored drag events with non-finite pointer coordinates.
- Validation: `npm test -- --run src\components\ui\Popup.test.jsx` (11 tests passed); `npm run build` (passed).

## 2026-12-13 - `src/components/ui/ShowHtml.jsx`

- Validate the filename, encode it for the help URL, and avoid showing stale results when the filename changes.
- Fall back to saved `html` when `extHTML` is not a string, and handle unhelpful fetch errors.
- Validation: `npm test -- --run src\components\ui\ShowHtml.test.jsx` (4 tests passed); `npm run build` (passed).

## 2026-12-13 - `src/components/ui/Version.jsx`

- Moved version display values out of the render path and added fallbacks for unavailable metadata and invalid base URLs.
- Normalized the logo URL so missing trailing slashes do not produce a broken asset path.
- Validation: `npm test -- --run src\components\ui\Version.test.jsx` (1 test passed); `npm run build` (passed).

## 2026-12-13 - `src/pages/ImportPage.jsx`

- Extracted import error messaging and added a safe fallback for non-`Error` thrown values or empty error messages.
- Added regression coverage for import failures that throw non-`Error` values.
- Validation: `npm test -- --run src\pages\ImportPage.test.jsx` (8 tests passed); `npm run build` (passed).

## 2026-12-13 - `src/components/planner/Scenarios.jsx`

- Consolidated saved-plan parsing and validation, skipped malformed records with warnings, and reused validated data for display and export.
- Preserved the current planner state when a selected saved-plan record is missing or invalid; simplified sorting and hardened displayed fields.
- Added regression coverage for malformed and incomplete saved-plan records.
- Validation: `npm test -- --run src\components\planner\Scenarios.test.jsx` (3 tests passed); `npm run build` (passed).

## 2026-12-13 - `src/components/planner/Account.jsx`

- Normalized saved account fields and logged malformed saved JSON instead of allowing it to break account rendering.
- Ignored invalid field updates and added regression coverage for malformed and incorrectly typed saved data.
- Validation: `npm test -- --run src\components\planner\Account.test.jsx` (2 tests passed); `npm run build` (passed).

## 2026-12-13 - `src/components/ui/NumberInput.jsx`

- Extracted currency-formatting constants and caret positioning, preserving the caret at the beginning of the value during edits.
- Removed an unused local ref and guarded callback/ref handling against invalid optional values.
- Added focused coverage for currency formatting, caret placement, and null/optional props.
- Validation: `npm test -- --run src\components\ui\NumberInput.test.jsx` (3 tests passed).

## 2026-12-13 - `src/components/ui/DataValue.jsx`

- Normalized input values and optional attributes to prevent invalid objects and non-finite numbers from reaching native inputs.
- Preserved controlled `value` precedence and the `val` default-value fallback.
- Added regression coverage for fallback behavior, invalid values, and invalid attributes.
- Validation: `npm test -- --run src\components\ui\DataValue.test.jsx` (3 tests passed); `npm run build` (passed).

## 2026-12-13 - `src/pages/PlannerPage.jsx`

- Validated saved planner state before reading it and logged storage read/write failures while preserving a usable default state.
- Validated modified-state and results inputs and extracted pane/status/storage constants.
- Added regression coverage for malformed, incomplete, and incorrectly typed saved planner state.
- Validation: `npm test -- --run src\pages\PlannerPage.test.jsx` (6 tests passed); `npm run build` (passed).

## 2026-12-13 - `src/components/planner/PlannerAdvanced.jsx`

- Hardened saved user/event data handling, rejected invalid or non-positive event amounts, and preserved earlier validation failures.
- Avoided mutating event lists when adding or removing entries and added focused regression coverage.
- Validation: `npm test -- --run src\components\planner\PlannerAdvanced.test.jsx` (7 tests passed); `npm run build` (passed).

## 2026-12-13 - `src/components/planner/Loan.jsx`

- Validated account options and saved loan fields, and safely recovered from malformed storage data.
- Guarded field updates and loan calculations against invalid values; added regression coverage for malformed storage and invalid numeric data.
- Validation: `npm test -- --run src\components\planner\Loan.test.jsx` (6 tests passed); `npm run build` (passed).

## 2026-12-13 - `src/pages/ToolsPage.test.jsx`

- Consolidated page and panel labels into module-level constants and reduced repeated heading assertions.
- Strengthened status bar coverage to verify the version component's logo is rendered.
- Validation: `npm test -- --run src\pages\ToolsPage.test.jsx` (3 tests passed).

## 2026-12-13 - `src/components/ui/HelpPanel.test.jsx`

- Replaced document-wide selectors with accessible role queries and render-scoped panel lookups.
- Removed unrelated local-storage and document-reset setup, and centralized repeated labels.
- Validation: `npm test -- src\components\ui\HelpPanel.test.jsx` (3 tests passed).

## 2026-12-13 - `src/components/planner/Property.test.jsx`

- Consolidated property fixture and render setup, removed redundant document/mock cleanup, and used accessible queries.
- Added coverage that property name and enabled-state changes persist to local storage.
- Validation: `npm test -- src\components\planner\Property.test.jsx` (3 tests passed).

## 2026-12-13 - `src/index.jsx`

- Moved bootstrap element/error values into named constants and validated the Vite base URL before using it.
- Preserved the existing router basename normalization for valid base URLs.
- Validation: `npm test -- --run src/App.test.jsx` (2 tests passed); `npm run build` (passed).

## 2026-12-13 - `src/pages/ToolsPage.jsx`

- Moved static page labels and attributes into module-level constants and moved the help handler outside the component.
- Cleaned up JSX formatting while preserving the page layout and help-popup behavior.
- Validation: `npm test -- --run src\pages\ToolsPage.test.jsx` (3 tests passed).

## 2026-12-13 - `src/components/planner/Event.test.jsx`

- Consolidated the saved-event fixture and repeated control checks, and scoped DOM queries to each render.
- Verified the delete button invokes its callback and removed redundant global DOM/mock cleanup.
- Validation: `npm test -- --run src\components\planner\Event.test.jsx` (17 tests passed).

## 2026-12-13 - `src/components/planner/Property.jsx`

- Normalized saved property data, handled malformed or inaccessible storage with warnings, and ignored invalid field updates.
- Added regression coverage for malformed and incorrectly typed saved data and unknown field IDs.
- Validation: `npm test -- --run src\components\planner\Property.test.jsx` (6 tests passed); `npm run build` (passed).

## 2026-12-13 - `src/components/planner/Event.jsx`

- Normalized saved event state and optional option lists, guarded storage and input handling, and simplified availability checks.
- Fixed the amount field wrapper ref so event-specific amount labels update safely; added regression coverage for malformed storage, missing lists, and custom labels.
- Validation: `npm test -- --run src\components\planner\Event.test.jsx` (19 tests passed); `npm run build` (passed).

## 2026-12-13 - `src/components/tools/MortgagePaymentTool.jsx`

- Normalized saved term and shared values, guarded optional callbacks, and validated calculation inputs before calculating.
- Extracted mortgage calculation validation and moved form labels and constraints into module-level constants.
- Added regression coverage for missing/invalid data and out-of-range values.
- Validation: `npm test -- --run src\components\tools\MortgagePaymentTool.test.jsx src\components\tools\ToolsPanel.test.jsx` (7 tests passed); `npm run build` (passed).

## 2026-12-13 - `src/components/tools/AmortizationTool.jsx`

- Normalized saved terms and shared input values, guarded optional callbacks, and validated all calculation fields and result values.
- Kept years/months within coherent duration limits and moved calculator labels and constraints into module-level constants.
- Added regression coverage for missing and malformed inputs, valid calculations, rejected durations, and shared-data updates.
- Validation: `npm test -- --run src/components/tools/AmortizationTool.test.jsx src/components/tools/MortgagePaymentTool.test.jsx src/components/tools/ToolsPanel.test.jsx` (11 tests passed); `npm run build` (passed).

## 2026-12-13 - `src/components/ui/SelectFromList.test.jsx`

- Consolidated the options fixture and render wrapper, removed unrelated local-storage setup, and asserted the selected value.
- Safely renders an empty option list for missing, non-array, or null-entry lists, with focused coverage.
- Added coverage for an enabled blank option and its optional selection state.
- Validation: `npm test -- --run src\components\ui\SelectFromList.test.jsx` (6 tests passed).

## 2026-12-13 - `src/components/tools/AccumulationTool.jsx`

- Normalized saved terms and shared input values, guarded optional callbacks, and validated all calculation fields and result values.
- Kept years and months within coherent duration limits and moved calculator labels and constraints into module-level constants.
- Added regression coverage for missing/malformed inputs, valid accumulation, and rejected out-of-range durations.
- Validation: `npm test -- --run src/components/tools/AccumulationTool.test.jsx` (3 tests passed); `npm run build` (passed).
