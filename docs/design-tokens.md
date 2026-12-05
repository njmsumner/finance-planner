# Design Tokens — Naming Conventions and Usage Guidelines

> **Purpose:** This document describes the design token system for the finance-planner application. All tokens are defined in `src/tokens.css` and imported globally via `src/index.jsx` (imported *before* `index.css`). The full token list is published in `src/tokens.css` for reference.

---

## 1. Token Categories

The token system is organized into four high-level categories. Each token follows a consistent `category-purpose` naming pattern so that new contributors can locate the right token by intent.

### 1.1 Color Primitives (`--color-*`)

Raw brand and UI colors. These are the foundational values — all other color tokens reference these via `var()`.

| Token | Value | Purpose |
|---|---|---|
| `--color-brand-primary` | `#77002e` | Brand accent color |
| `--color-brand-primary-hover` | `#a50e48` | Brand hover state |
| `--color-brand-badge` | `#cc2062` | Badge accent |
| `--color-brand-link` | `#fcb8d2` | Link color |
| `--color-text-primary` | `#2c292b` | Body / heading text |
| `--color-surface` | `#ffffff` | Light surface / card bg |
| `--color-bg-subtle` | `#fcf3f6` | Subtle background (body, popups) |
| `--color-border-light` | `#cccccc` | Light border / table cell borders |
| `--color-border-medium` | `#4f4f4f` | Popup border, medium emphasis |
| `--color-divider` | `#000000` | Divider / line borders |
| `--color-focus` | `#005fcc` | Focus-visible outline |
| `--color-error` | `#ff0000` | Error state |
| `--color-error-bg` | `#ffc0c0` | Error message background |
| `--color-disabled` | `#808080` | Disabled state |
| `--color-interactive-hover` | `#eeeeee` | Hover subtlety on interactive elements |
| `--color-row-hover` | `#f5f5f5` | Row hover background |
| `--color-shadow-subtle` | `rgba(0, 0, 0, 0.2)` | Low-elevation shadow |
| `--color-shadow-strong` | `#888888` | High-elevation shadow |
| `--color-white` | `#ffffff` | Explicit white |

### 1.2 Color Semantic Aliases (`--color-*`)

Purpose-driven names mapped directly to primitives. Consumers should reference these by name — if the underlying primitive changes, the alias updates automatically.

| Token | Maps To | Purpose |
|---|---|---|
| `--color-primary` | `--color-brand-primary` | Primary action (buttons, header bar) |
| `--color-primary-hover` | `--color-brand-primary-hover` | Hover state of primary actions |
| `--color-text` | `--color-text-primary` | Text hierarchy |
| `--color-text-on-primary` | `--color-white` | Text on primary background |
| `--color-text-link` | `--color-brand-link` | Link styling |
| `--color-surface-primary` | `--color-surface` | Card, popup surfaces |
| `--color-surface-subtle` | `--color-bg-subtle` | Subtle surface background |
| `--color-border` | `--color-border-light` | General border |
| `--color-border-strong` | `--color-border-medium` | Popup border, strong emphasis |
| `--color-border-focus` | `--color-focus` | Focus-visible outline |
| `--color-border-error` | `--color-error` | Error border styling |
| `--color-badge` | `--color-brand-badge` | Badge accent |
| `--color-error-surface` | `--color-error-bg` | Error message background |
| `--color-disabled-surface` | `--color-disabled` | Disabled state surface |
| `--color-overlay-backdrop` | `--color-shadow-strong` | Overlay / elevation |
| `--color-elevation-low` | `--color-shadow-subtle` | Low elevation shadow |
| `--color-elevation-high` | `--color-shadow-strong` | High elevation shadow |
| `--color-hover-subtle` | `--color-interactive-hover` | Subtle interactive hover |
| `--color-hover-row` | `--color-row-hover` | Table row hover |

### 1.3 Spacing Primitives (`--space-*`)

Base scale values in pixels, rems, and percentages. These are the raw numeric values.

| Token | Value | Kind |
|---|---|---|
| `--space-0` | `0` | Zero |
| `--space-1` | `2px` | Pixel scale |
| `--space-2` | `4px` | Pixel scale |
| `--space-3` | `6px` | Pixel scale |
| `--space-4` | `8px` | Pixel scale |
| `--space-6` | `12px` | Pixel scale |
| `--space-50` | `50px` | Pixel scale |
| `--space-500` | `500px` | Pixel scale |
| `--space-0-2` | `0.2rem` | Rem scale |
| `--space-0-5` | `0.5rem` | Rem scale |
| `--space-1rem` | `1rem` | Rem scale |
| `--space-2rem` | `2rem` | Rem scale |
| `--space-2pct` | `2%` | Percentage scale |
| `--space-32pct` | `32%` | Percentage scale |
| `--space-32-5pct` | `32.5%` | Percentage scale |
| `--space-60pct` | `60%` | Percentage scale |
| `--space-90pct` | `90%` | Percentage scale |
| `--space-99pct` | `99%` | Percentage scale |
| `--space-100pct` | `100%` | Percentage scale |

### 1.4 Spacing Semantic Aliases (`--space-*`)

Purpose-driven spacing names that reference primitive values.

| Token | Maps To | Purpose |
|---|---|---|
| `--space-layout-margin` | `--space-0-5` | Layout margin |
| `--space-layout-margin-auto` | `0.5rem auto` | Layout centering |
| `--space-container-max` | `--space-500` | Max container width |
| `--space-panel-gap` | `--space-1` | Panel gap |
| `--space-panel-padding` | `--space-2` | Panel internal padding |
| `--space-panel-margin` | `--space-2` | Panel margin |
| `--space-card-padding` | `--space-4` | Card padding |
| `--space-popup-padding` | `--space-3` | Popup internal padding |
| `--space-popup-bar-padding` | `--space-1` | Popup bar padding |
| `--space-form-label-gap` | `--space-0-5` | Form label gap |
| `--space-form-input-padding` | `--space-1` | Form input padding |
| `--space-btn-padding` | `0.2rem 0.6rem` | Button padding (literal value) |
| `--space-btn-gap` | `--space-0-5` | Button gap |
| `--space-table-cell-padding` | `--space-2` | Table cell padding |
| `--space-spacer-sm` | `--space-50` | Spacer div height |
| `--space-spacer-lg` | `--space-500` | Spacer / max-height div |

### 1.5 Size Tokens (`--size-*` / `--height-*` / `--width-*` / `--radius-*` / `--shadow-*`)

Explicit dimensions for layout, borders, and shadows.

#### Heights

| Token | Value | Purpose |
|---|---|---|
| `--height-header` | `4rem` | Header height |
| `--height-popup-bar` | `28px` | Popup bar height |
| `--height-btn` | `33px` | Button height |
| `--height-spacer-sm` | `50px` | Small spacer |
| `--height-spacer-lg` | `500px` | Large spacer |
| `--height-help-container` | `70px` | Help container |
| `--height-textarea-min` | `60px` | Textarea min-height |
| `--height-error-container` | `45px` | Error container |
| `--height-panel-min` | `230px` | Panel minimum height |
| `--height-iframe-help` | `360px` | Help iframe |
| `--height-popup-max` | `400px` | Popup max-height |

#### Widths

| Token | Value | Purpose |
|---|---|---|
| `--width-input-default` | `160px` | Default input width |
| `--width-input-number` | `75px` | Number input width |
| `--width-input-currency` | `100px` | Currency input width |
| `--width-input-dataval-wide` | `296px` | Wide data-value input |
| `--width-popup-max` | `500px` | Popup max-width |
| `--width-panel-filter` | `320px` | Panel filter width |
| `--width-checkbox-scale` | `24px` | Checkbox scale |
| `--width-main` | `97%` | Main content width |

#### Border Radius

| Token | Value | Purpose |
|---|---|---|
| `--radius-sm` | `4px` | Small radius |
| `--radius-md` | `6px` | Medium radius |
| `--radius-pill` | `12px` | Pill-style radius |

#### Shadows

| Token | Value | Purpose |
|---|---|---|
| `--shadow-card` | `0 2px 8px var(--color-elevation-low)` | Card shadow |
| `--shadow-popup` | `6px 6px 5px var(--color-elevation-high)` | Popup shadow |
| `--shadow-focus` | `0 0 0 3px var(--color-border-focus)` | Focus ring |

### 1.6 Typography Primitives (`--font-*`)

Raw font values — family, sizes, and weights.

| Token | Value | Purpose |
|---|---|---|
| `--font-family-base` | `'Open Sans', sans-serif` | Base font family |
| `--font-size-h1` | `1.6rem` | Heading level 1 |
| `--font-size-h2` | `1.2rem` | Heading level 2 |
| `--font-size-h3` | `1.1rem` | Heading level 3 |
| `--font-size-logo` | `2rem` | Logo / H1-scale display |
| `--font-size-btn-lg` | `1.5rem` | Large button text |
| `--font-weight-bold` | `bold` | Headings, table headers |
| `--font-weight-semi-bold` | `600` | Form labels |
| `--font-weight-normal` | `400` | Body text |
| `--font-weight-inherit` | `inherit` | Inherit weight |

### 1.7 Typography Semantic Aliases (`--font-*`)

Purpose-driven names mapped to primitives.

| Token | Maps To | Purpose |
|---|---|---|
| `--font-family` | `--font-family-base` | Base font family reference |
| `--font-size-heading-xl` | `--font-size-logo` | Extra-large heading |
| `--font-size-heading-lg` | `--font-size-h1` | Large heading |
| `--font-size-heading-md` | `--font-size-h2` | Medium heading |
| `--font-size-heading-sm` | `--font-size-h3` | Small heading |
| `--font-size-btn-lg` | `--font-size-btn-lg` | Large button text (self-reference) |
| `--font-weight-heading` | `--font-weight-bold` | Heading weight |
| `--font-weight-label` | `--font-weight-semi-bold` | Form label weight |
| `--font-weight-body` | `--font-weight-normal` | Body text weight |

---

## 2. Naming Conventions

All tokens follow the convention documented at the top of `src/tokens.css`:

| Pattern | Category | Example |
|---|---|---|
| `--color-{category}-{purpose}` | Color primitives & semantic aliases | `--color-primary`, `--color-error` |
| `--space-{scale}` | Spacing primitives (px / rem / %) | `--space-4`, `--space-0-5`, `--space-32pct` |
| `--space-{semantic}` | Spacing semantic aliases | `--space-panel-padding`, `--space-btn-gap` |
| `--size-{dimension}-{purpose}` | Width / height / border-radius / shadow | `--height-header`, `--width-input-default`, `--radius-pill`, `--shadow-card` |
| `--font-{property}-{variant}` | Typography primitives & semantic aliases | `--font-size-h1`, `--font-weight-semi-bold`, `--font-family-base` |

**Key rules:**

- Use **primitive** tokens (`--space-4`, `--color-brand-primary`) when defining new tokens or when the raw value matters.
- Use **semantic** tokens (`--space-panel-padding`, `--color-primary`) in component styles so values can be updated in one place.
- Semantic aliases may reference other aliases or primitives via `var()`. The chain always terminates at a primitive.
- Percentages (`--space-32pct`, etc.) are for width/max-width values; pixel/rem values are for spacing, sizing, and shadows.
- Border-radius tokens (`--radius-*`) use pixel values.
- Shadow tokens (`--shadow-*`) use the `var()` pattern referencing elevation tokens or literal values with `var()`.

---

## 3. Primitive vs. Semantic Tokens

| Aspect | Primitive Tokens | Semantic Tokens |
|---|---|---|
| **What they are** | Raw values (hex, px, rem, %). The "atoms" of the token system. | Named intentions — "what this value is for" not "what it looks like". |
| **Naming pattern** | `--color-brand-primary`, `--space-50`, `--font-size-h1` | `--color-primary`, `--space-panel-padding`, `--font-weight-body` |
| **Dependency** | No `var()` references; self-contained. | Typically reference other tokens via `var(--color-primary)` or `var(--space-2)`. |
| **When to use** | When defining new tokens, creating semantic aliases, or when the raw value must be exposed (e.g., in a theming API). | In component CSS, JSX style props, and any place where the business intent matters more than the raw value. |
| **Example** | `--color-error: #ff0000` | `--color-error-surface: var(--color-error-bg)` |

**Rule of thumb:** If another token references it via `var()`, it's a semantic (or higher-level) token. If it's a standalone value with no `var()` dependency, it's a primitive.

---

## 4. Correct Usage Examples

### 4.1 In CSS (tokens.css or component styles)

```css
/* ✅ Correct — use semantic alias */
.button-primary {
  background-color: var(--color-primary);
  color: var(--color-text-on-primary);
  border: 2px solid var(--color-border-strong);
}

/* ✅ Correct — reference primitive directly when defining an alias */
--color-primary-hover: var(--color-brand-primary-hover);

/* ❌ Wrong — hardcoding hex values */
.background-subtle {
  background-color: #fcf3f6; /* should be var(--color-bg-subtle) */
}

/* ❌ Wrong — skipping the semantic chain */
.text-error {
  color: #ff0000; /* should be var(--color-error) */
}
```

### 4.2 In JSX (inline styles via CSS custom properties)

```jsx
/* ✅ Correct — reference token via CSS variable */
<div style={{ color: 'var(--color-text-primary)' }}>...</div>

/* ✅ Correct — use a designated spacing token */
<div style={{ marginBottom: 'var(--space-4)' }}>...</div>

/* ❌ Wrong — literal pixel values in JSX style */
<div style={{ marginBottom: '8px' }}>...</div>
```

### 4.3 In JavaScript (theme / token API)

```js
// ✅ Correct — look up by semantic name
const getPrimaryColor = () => getComputedStyle(document.documentElement).getPropertyValue('--color-primary').trim();

// ✅ Correct — fallback to primitive if alias not defined
const getSafeColor = (token) => {
  const value = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  return value || getComputedStyle(document.documentElement).getPropertyValue('--color-error').trim();
};
```

---

## 5. Migration Guidance — Replacing Hardcoded Values

The audit (see `docs/CSS_AUDIT.md`) identified many hardcoded color, spacing, and typography values across the codebase. This section maps the most common hardcoded values to their replacement tokens.

### 5.1 Color Hardcode Migrations

| Hardcoded Value | Appears In | Replace With | Effort |
|---|---|---|---|
| `#77002e` | Header bg, action button bg, button border | `--color-primary` | Low — one CSS variable swap |
| `#a50e48` | Button hover bg + border | `--color-primary-hover` | Low |
| `#cc2062` | Badge bg | `--color-badge` | Low |
| `#fcb8d2` | Link color | `--color-text-link` or `--color-brand-link` | Low |
| `#2c292b` | h1/h2/h3 text, form input color | `--color-text-primary` | Low |
| `#ffffff` | Table bg, msgHover bg | `--color-surface` (light) | Low |
| `#fcf3f6` | Body bg, popup bar bg | `--color-bg-subtle` | Low |
| `#cccccc` / `#ddd` | Table cell borders | `--color-border-light` | Low (consolidates two values) |
| `#4f4f4f` | Popup border | `--color-border-medium` | Low |
| `#000000` | Divider / line borders | `--color-divider` | Low |
| `rgba(0,0,0,0.2)` | box-shadow in Card | `--color-shadow-subtle` | Low |
| `#888888` | Popup box-shadow | `--color-shadow-strong` | Low |
| `red` | Error message border | `--color-error` | Low |
| `grey` | Disabled button bg | `--color-disabled` | Low |
| `#eeeeee` | Interactive hover | `--color-interactive-hover` | Low |
| `#f5f5f5` | Row hover bg | `--color-row-hover` | Low |
| `#005fcc` | Focus-visible outline | `--color-focus` | Low |

### 5.2 Spacing Hardcode Migrations

| Hardcoded Value | Appears In | Replace With | Effort |
|---|---|---|---|
| `0px` | body margin, various resets | `--space-0` | Low |
| `2px` | Panel/padding, various spacing | `--space-2` | Low |
| `4px` | Panelitem margin/padding | `--space-4` | Low |
| `0.5rem auto` | Layout centering | `--space-layout-margin-auto` | Medium (layout change) |
| `1px` | msgHover border | `--space-1` (if defined) or `--color-border-light` for border-width | Low |
| `0.2rem` | Various msgHover padding | `--space-0-2` | Low |
| `8px` | popup_content padding | `--space-8` (if defined) or `--space-4` | Low |
| `6px` | popup_content vertical padding | `--space-3` or `--space-4` | Low |
| `2%` / `32%` / `32.5%` / `60%` / `90%` / `99%` / `100%` | Various widths | Corresponding `--space-*pct` token | Low |
| `0.6rem` | btn padding horizontal | Literal `0.6rem` (no exact semantic alias; consider documenting) | Medium |
| `1rem` | Layout implied padding | `--space-1rem` | Low |
| `320px` / `500px` / `296px` / `24px` / `160px` / `100px` / `75px` | Specific component widths | Corresponding `--width-*` or `--space-*px` token | Low |

### 5.3 Typography Hardcode Migrations

| Hardcoded Value | Appears In | Replace With | Effort |
|---|---|---|---|
| `1.6rem` | h1 font-size | `--font-size-h1` | Low |
| `1.2rem` | h2 font-size | `--font-size-h2` | Low |
| `1.1rem` | h3 font-size | `--font-size-h3` | Low |
| `2rem` | logo/font-family scale | `--font-size-logo` | Low |
| `1.5rem` | button font-size | `--font-size-btn-lg` | Low |
| `bold` | table headers, form labels | `--font-weight-bold` | Low |
| `600` | form labels | `--font-weight-semi-bold` | Low |

**Migration pattern:** Search for the hardcoded value across `src/`, replace with `var(--token-name)`, and verify the visual output with `npm run build` + local inspection. Use `npm run test` to confirm no regressions.

---

## 6. When to Add New Tokens

Add a new token when:

1. **A value is reused 3+ times** across the codebase with the same semantic meaning (e.g., a specific shade of blue used on 5 components).
2. **A value represents a meaningful intent** that isn't captured by an existing token (e.g., `--color-success` for positive feedback, even if only used once today).
3. **A value needs to be configurable theming** (e.g., a brand color that might change per client).
4. **A value is a "compound" of existing tokens** — prefer creating a semantic alias that references existing primitives rather than a new primitive.

**Do NOT add a new token when:**

- The value is a one-off used in exactly one place and has no likelihood of reuse. Instead, consider whether it can be expressed as a semantic alias referencing an existing primitive, or just keep it as a hardcoded value with a comment referencing the token it should eventually become.
- The value is purely presentational and has no semantic meaning (e.g., a specific pixel offset for a one-off animation). Use CSS custom properties locally or a inline value with a TODO to extract into a token later.
- The value duplicates an existing token's purpose. Review the token categories first.

**Process for adding a token:**

1. Search `src/` to confirm the value isn't already captured.
2. Decide the category (color, spacing, size, typography) and whether it should be primitive or semantic.
3. Choose a name following the `category-purpose` pattern documented in §2.
4. Add the token definition to `src/tokens.css` in the appropriate section.
5. Update any existing usages to reference the new token via `var()`.
6. Run `npm run build` and `npm test` to verify.
7. Add an entry to this documentation (section §1 or §§ as appropriate).

---

## 7. Do / Don't Quick Reference

| ✅ Do | ❌ Don't |
|---|---|
| Use `var(--color-primary)` for primary-action elements | Hardcode `#77002e` directly in component styles |
| Reference spacing via `var(--space-4)` or semantic aliases | Use raw `8px` or `0.5rem` literals in JSX/style props |
| Group related tokens together in `tokens.css` (color primitives, then semantic aliases) | Scatter color values across multiple CSS files without a single source of truth |
| When creating a new semantic alias, have it reference a primitive via `var()` | Define a semantic alias that duplicates a primitive's value without `var()` linkage |
| Use `--radius-pill` for pill-shaped buttons and inputs | Use raw `12px` border-radius in multiple places |
| Reserve `--color-error` / `--color-success` for status feedback | Use `red` / `green` hex literals directly in business logic |
| Keep the `tokens.css` import **before** `index.css` in `index.jsx` | Import order reversed — tokens must be defined before other CSS consumes them |
| When unsure, add a primitive first, then a semantic alias referencing it | Add only a semantic alias with no primitive backbone — it becomes a "black box" with no fallback |
| Document new tokens in this file immediately after adding them to `tokens.css` | Forget to update this documentation — it quickly becomes out of sync |

---

## 8. Directory & Import Conventions

- **Token definitions:** `src/tokens.css` — single source of truth. All custom properties defined here.
- **Global import:** `src/index.jsx` imports `./tokens.css` **before** `./index.css` so tokens are available everywhere.
- **Component styles:** Prefer referencing tokens via `var(--token-name)`. If a component has its own CSS module, tokens are still globally available.
- **JavaScript:** Use `getComputedStyle(document.documentElement).getPropertyValue('--token-name')` to read token values at runtime, or `getPropertyValue` from `document.documentElement.style`.
- **Do not edit `dist/`** — it is generated output from `npm run build`.
- **Do not edit `public/`** static files unless adding new assets; those are served unchanged.

---

## 9. Revision History

| Date | Change | Author |
|---|---|---|
| 2026-12-05 | Initial documentation created alongside `src/tokens.css` v1.0 (44 tokens across color, spacing, size, typography categories) | react-dev |