# Finance Planner

A client-side financial planning app for modelling savings, loans, property and scheduled events. Plan data and calculator inputs are stored locally in the browser.

## GitHub Pages

Your site is live at https://njmsumner.github.io/finance-planner/

## Development

```sh
npm ci
npm run dev
```

Open the app at `http://localhost:5173/finance-planner/`.
Run `npm run list:vite` in another terminal to list this project's Vite processes; pass `-- --kill` to stop all matches.

## Static files and production build

Put static files that should be served unchanged in `public/`; Vite copies them into the root of the production output. Run `npm run build` to generate the deployable site in `dist/` (the `build` script is a command, not a folder). Before building, it combines the help fragments into `public/html/help.html`, which Vite then copies to `dist/html/help.html`. The combined help is served at `/finance-planner/html/help.html`; the agent guide at `public/llms.txt` is served at `/finance-planner/llms.txt`. Run `npm run build:help` to generate the combined help on its own. Do not edit `dist/` directly; it is generated output.

## Quality checks

```sh
npm test
npm run build
npm run preview

python -m unittest discover -s tests/cli -v
```

Vitest uses axe-core to check rendered test output for accessibility violations.
Vitest discovery is scoped to `src/**/*.test.{js,jsx,ts,tsx}`; Playwright specs under `e2e/` are not run by `npm test`.
Vitest uses the `vmThreads` pool to reuse jsdom per worker while retaining per-file isolation.
The Python unittest exercises the Python CLI wrapper and Node plan bridge; it requires Python 3 and Node.js. It writes the result to `tests/cli/output.json`.

## GitHub Actions

- `.github/workflows/test.yml` runs `npm test` on pushes to any branch, pull requests targeting `main`, and manual runs.
- `.github/workflows/deploy.yml` runs on pushes to `main` and manual runs. It installs dependencies, runs `npm test`, builds the site, and deploys `dist/` to GitHub Pages. Keeping its own test step ensures a failing test run blocks that deployment.
- Both workflows run tests on pushes to `main`; this overlap is intentional so the deployment workflow independently gates publishing.

## Main workflows

- Review the current plan horizon on the homepage and use its cards to open Planner, Events, Results, Plans, or Tools.
- Enter accounts, loans and property in the Planner.
- Schedule account, property and target events; use Quick Add to start an event with its type selected.
- Calculate monthly results, inspect detailed rows, and export CSV, HTML, or structured JSON.
- Save, compare, import and export plans from Plans.
- Use the mortgage payment, amortization and accumulation calculators in Tools.

For programmatic single-plan calculations and the Node CLI bridge, see the [calculated results and standalone API documentation](docs/results-json-export.md).

## Plan storage and backups

Saved plans are stored in the browser's local storage, not on a server or in a user account. Storage belongs to the browser profile and site origin, so it is not shared across devices, profiles, or different origins; clearing site data can remove it. The `/finance-planner/` path does not create a separate storage area from other paths on the same origin.

Export an individual plan from its card or export all plans together on the Plans page to keep a backup, and import the JSON file to restore it. Plan exports contain saved plan data but omit the cached `result_data` calculation snapshot. Edits made after calculating results may not be reflected in the saved snapshot until results are calculated again.

On the Import page, paste a saved plan object or array and preview it before importing. Each plan needs a non-empty `user.safe_name`; invalid records, duplicate `cfg_<safe_name>` keys (exact name matches), and keys that already exist in browser storage block the import. Plans without calculated results are listed as not yet calculated, missing entity ID arrays are inferred from keys such as `account1`, and a missing start date defaults to the first day of next month. Existing plans are never overwritten.

The [saved-plan schema](public/sample-json/plan-input.schema.json) and [sample input](public/sample-json/sample-input.json) are also served under `/finance-planner/sample-json/` on the deployed site.

The app uses React 19, React Router 7, Vite 8 and Vitest 5. It is configured for deployment under `/finance-planner/`.

## Migration Notes

Implemented the migrated app. The staging-to-target comparison is clean, and the legacy repository's 22 pre-existing status entries were unchanged.

- Migrated to React 19.3.1, React Router 7.18.7, Vite 8.4.0, and Vitest 5.1.2.
- Preserved the planner, results, saved plans, import/export, help, and calculator flows.
- Updated the React entry point and routing, modernized navigation, popup, inputs and calculators, and fixed zero-interest calculations, month-end date handling, and clearing saved plans without erasing current or calculator data.
- Verification: 22 tests passed; production build succeeded; production-preview smoke tests passed on all six routes. A sample planner forecast matched the legacy output. Zero-interest mortgage calculation displayed £1,000/month with £0 interest.
- The domain-heavy planner calculation and editing components remain class-based to preserve their existing behavior; they run under React 19 and were smoke-tested.

## e2e Testing - Playwright

For a repeatable localStorage baseline for browser-agent runs, see the [browser automation setup and cleanup guide](docs/browser-automation.md).

In this repository, npm test runs Vitest only; it won’t run the Playwright spec. package.json doesn’t currently declare a Playwright script or @playwright/test dependency. To run smoke-test.spec.ts: install it with npm install --save-dev @playwright/test, install the browser with npx playwright install chromium, start the app in one terminal using npm run dev, then in another run npx playwright test e2e/smoke-test.spec.ts. The spec expects the app at http://localhost:5173/finance-planner/.
