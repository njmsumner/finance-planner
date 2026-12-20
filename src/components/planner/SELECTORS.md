# Planner entity selectors

Use accessible semantics first in component tests and browser automation:

- Find controls by role and their visible/accessibility name. Repeated controls include the entity type and number (for example, `Account 2 balance`, `Loan 2 account from`, `Property 2 interest rate`, and `Event 2 event date`). Delete buttons are named `Delete account 2`, `Delete loan 2`, `Delete property 2`, or `Delete event 2`.
- Each repeated entity panel exposes its stable entity key through `data-id` (`account2`, `loan2`, `property2`, `event2`). Individual fields retain their existing domain field key in `data-id`, so a scoped locator can use `[data-id="account2"] [data-id="balance"]` when a semantic locator is not suitable.
- Add controls are distinguished by their accessible names (`Add account`, `Add loan`, `Add property`). Duplicate `data-id` values such as `add_button` are not unique selectors.
- Do not add IDs to repeated controls. Use `data-testid` only if a control cannot be reliably located by role/name or by the entity-and-field `data-id` convention above.

Keep the accessible name contextual while retaining concise visible field labels; use `aria-label` for repeated fields where applying a visible per-entity label would make the form noisy.
