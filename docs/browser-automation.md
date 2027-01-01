# Repeatable browser automation state

Use this development-only helper when a browser-agent run needs a known planner and saved-plan baseline. The checked-in fixture is `e2e/fixtures/demo-plan.json`; it fixes the scenario name (`Automation Demo Plan`), safe name (`AutomationDemoPlan`), start date (`2027-02-01`), accounts, loan, property, and one saved-plan entry. It intentionally does not depend on the current date or on calculator results.

## Load the demo plan

1. From the repository root, install dependencies and start Vite:

   ```sh
   npm ci
   npm run dev
   ```

2. Open `http://localhost:5173/finance-planner/` in the browser profile used for automation.
3. In that tab's developer console, load the helper, set up the fixture, then reload the page:

   ```js
   await import('/finance-planner/e2e/browser-automation-state.js').then(({ setupDemoPlan }) => {
     console.table(setupDemoPlan());
   });
   location.reload();
   ```

`setupDemoPlan()` first removes the app-owned planner state listed below and any previous `cfg_` saved plans, then writes the fixture and verifies every written value by reading it back. Running it repeatedly produces the same storage snapshot. The browser reload is important: it makes the running React app read the newly seeded storage instead of keeping stale in-memory component state.

## Clean up after a run

Run in the same app tab's developer console:

```js
await import('/finance-planner/e2e/browser-automation-state.js').then(({ resetPlannerState, readPlannerState }) => {
  const cleanup = resetPlannerState();
  console.log(cleanup.removedKeys, cleanup.remainingState);
  console.log(readPlannerState());
});
location.reload();
```

`remainingState` and the subsequent `readPlannerState()` should both be `{}`. The helper removes only the Finance Planner's known exact keys (`user`, `advanced`, `current_plan`, result/date cache keys, and `sortOrder`), planner entity keys matching `accountN`, `loanN`, `propertyN`, or `eventN` (including negative numeric IDs), and the app's `cfg_` saved-plan and `tool_` calculator namespaces. It preserves other localStorage keys; it never calls `localStorage.clear()`.

Use this only on the Finance Planner development origin. The `e2e/` helper is outside the app's imported source tree and is not copied into the production build, so the browser-console setup API is not available on the deployed site. Keep the helper and fixture under `e2e/` if adding automation-only assets; do not move them into `public/` or import them from production app code.
