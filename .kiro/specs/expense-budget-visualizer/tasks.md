# Implementation Plan: Expense & Budget Visualizer

## Overview

Implement the three-file vanilla JavaScript application incrementally: scaffold the HTML shell and CSS foundation first, then build each `App.*` sub-module inside the IIFE in `js/app.js`, and finally wire everything together through `App.EventHandlers` and `App.init()`. Property-based tests and unit tests are placed in standalone HTML test pages that require no build tool.

---

## Tasks

- [x] 1. Scaffold `index.html` and `css/style.css`
  - [x] 1.1 Create `index.html` with full semantic structure
    - Write the complete HTML shell: `<header id="balance-bar">` with `#balance-display` and `#theme-toggle`, `<nav id="main-nav">` with four `.tab-btn` elements (`data-tab` = `transactions`, `chart`, `monthly`, `categories`), and `<main>` with the four `<section>` panels (`#tab-transactions`, `#tab-chart`, `#tab-monthly`, `#tab-categories`)
    - Include `<form id="transaction-form">` with Item Name text input (maxlength 100), Amount number input, Category `<select>`, and a submit button inside `#tab-transactions`
    - Include `<ul id="transaction-list">` inside `#tab-transactions`
    - Include `<canvas id="spending-chart">` and `<p id="chart-placeholder" hidden>` inside `#tab-chart`
    - Include `<div id="monthly-summary">` inside `#tab-monthly`
    - Include `<form id="category-form">` with a text input and submit button, and `<ul id="category-list">` inside `#tab-categories`
    - Add CDN `<script>` tag for Chart.js 4 (`https://cdn.jsdelivr.net/npm/chart.js@4/dist/chart.umd.min.js`) before `<script src="js/app.js"></script>`
    - _Requirements: 1.2, 1.4, 3.1, 3.2, 4.1, 5.4, 6.1, 7.1_

  - [x] 1.2 Create `css/style.css` with base styles and CSS custom properties
    - Define CSS custom properties on `:root` for light-mode colors (background, surface, text, accent, border, error) and override all of them on `body.dark-mode`
    - Add `transition: background-color 0.3s, color 0.3s` on `body` for smooth theme switching
    - Style `#balance-bar` with `position: fixed; top: 0; width: 100%; z-index: 100` so it stays visible while scrolling
    - Set `overflow-y: auto; max-height: 60vh` (or equivalent) on `#transaction-list` to make it scrollable
    - Set base `font-size: 16px` (≥ 14px) on `body`; use `rem` units for all text
    - Add responsive layout rules ensuring no horizontal overflow at viewport widths 320 px–1920 px (use `max-width`, `padding`, flexbox/grid)
    - _Requirements: 1.1, 5.4, 9.2, 10.3, 10.4, 10.5_

- [x] 2. Implement `App.Store` — localStorage CRUD and in-memory state
  - [x] 2.1 Create the IIFE wrapper and `App.Store` skeleton in `js/app.js`
    - Open the IIFE: `const App = (function() { … return App; })();`
    - Declare `App.Store` with in-memory state properties: `transactions = []`, `categories = []` (runtime list = defaults + custom), `theme = 'light'`, and a `DEFAULT_CATEGORIES` constant `['Food', 'Transport', 'Fun']`
    - Implement `Store.loadAll()`: read `ebv_transactions`, `ebv_categories`, `ebv_theme` from `localStorage` via `JSON.parse` inside a `try/catch`; populate in-memory arrays; on parse error call `Renderer.showError` with a load-failure message
    - Implement `Store.saveTransactions()`, `Store.saveCategories()`, `Store.saveTheme()`: each calls `localStorage.setItem` inside a `try/catch` and, on error, calls `Renderer.showError` with a save-failure message
    - Implement pure transform helpers: `Store.addTransaction(tx)` (returns new array), `Store.deleteTransaction(id)` (returns new array), `Store.addCategory(name)` (returns new array)
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 7.3_

  - [x] 2.2 Write property test for `Store` persistence round-trip (Property 1)
    - **Property 1: Transaction Persistence Round-Trip**
    - **Validates: Requirements 2.1, 2.2, 2.3**
    - Create `tests/pbt.html` loading fast-check from CDN; for any array of valid transaction records, `Store.saveTransactions()` then `Store.loadAll()` returns a deeply equal array

  - [x] 2.3 Write property test for `Store.addTransaction` and `Store.deleteTransaction` (Properties 2, 6)
    - **Property 2: Valid Transaction Input Is Accepted**
    - **Property 6: Delete Removes Exactly the Targeted Transaction**
    - **Validates: Requirements 3.3, 4.3, 5.1**
    - In `tests/pbt.html`: `addTransaction` increases array length by 1; `deleteTransaction(id)` decreases length by 1, removes only the targeted id, preserves relative order of all others

- [x] 3. Implement `App.Validator` — pure validation functions
  - [x] 3.1 Implement all three `Validator` functions
    - `Validator.validateName(name)`: returns `{ valid: false, error: '…' }` when name is empty or whitespace-only; returns `{ valid: false }` when name exceeds 100 chars; otherwise `{ valid: true }`
    - `Validator.validateAmount(rawString)`: returns `{ valid: false }` when the parsed value is NaN, zero, negative, or > 999,999,999.99, or has more than 2 decimal places; otherwise `{ valid: true }`
    - `Validator.validateCategoryName(name, existing)`: returns `{ valid: false }` for empty/whitespace-only, name > 50 chars, or case-insensitive match against any element of `existing`; otherwise `{ valid: true }`
    - _Requirements: 3.4, 3.5, 7.4, 7.5_

  - [x] 3.2 Write property tests for `Validator` (Properties 3, 4, 12, 13)
    - **Property 3: Invalid Amount Inputs Are Rejected**
    - **Property 4: Empty or Whitespace Name Is Rejected**
    - **Property 12: Duplicate Category Is Rejected (Case-Insensitive)**
    - **Property 13: Whitespace-Only Category Name Is Rejected**
    - **Validates: Requirements 3.4, 3.5, 7.4, 7.5**
    - In `tests/pbt.html`: use `fc.oneof(fc.constant(0), fc.float({max:0}), fc.string())` for P3; `fc.stringOf(fc.constantFrom(' ','\t','\n'))` for P4 and P13; case variants for P12

- [x] 4. Implement `App.Formatter` — pure formatting helpers
  - [x] 4.1 Implement all four `Formatter` functions
    - `Formatter.toMoney(number)`: formats to 2 decimal places with comma thousands separator (e.g. `1234.5` → `"1,234.50"`); `0` → `"0.00"`
    - `Formatter.toMonthKey(isoDate)`: extracts `"YYYY-MM"` from an ISO 8601 date string
    - `Formatter.toMonthLabel(key)`: converts `"2025-06"` → `"June 2025"` using `Intl.DateTimeFormat` or equivalent
    - `Formatter.toDisplayDate(iso)`: converts ISO string → `"25 Jun 2025"` format
    - _Requirements: 4.1, 5.1, 8.1_

  - [x] 4.2 Write property test for `Formatter.toMoney` balance calculation (Property 8)
    - **Property 8: Balance Calculation Correctness**
    - **Validates: Requirements 5.1, 5.2, 5.3**
    - In `tests/pbt.html`: for any array of positive floats, `Formatter.toMoney(sum)` matches the expected 2-decimal string; empty array yields `"0.00"`

- [x] 5. Implement `App.ChartManager` — Chart.js lifecycle
  - [x] 5.1 Implement `ChartManager.buildChartData` and `ChartManager.update`
    - `ChartManager.buildChartData(transactions, categories)`: group transactions by category, compute per-category percentage of total, return `{ labels, data, backgroundColor }` where `backgroundColor` is drawn from a static 13-color palette with all unique hex values; returns an empty structure when `transactions` is empty
    - `ChartManager.update(transactions, categories)`: if `typeof Chart === 'undefined'` show a text fallback; if `transactions` is empty, hide canvas and show `#chart-placeholder`; otherwise show canvas, hide placeholder, create a new `Chart` instance if none exists or call `.update()` on the existing one to avoid duplicate canvas contexts
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

  - [x] 5.2 Write property tests for `ChartManager.buildChartData` (Properties 9, 10)
    - **Property 9: Pie Chart Data Proportions Are Correct**
    - **Property 10: Pie Chart Colors Are Distinct Per Category**
    - **Validates: Requirements 6.1, 6.4**
    - In `tests/pbt.html`: for any non-empty transaction array, sum of `data` values ≈ 100 (floating-point tolerance); for 1–13 category labels, `backgroundColor` array has all unique values

- [ ] 6. Implement `App.Renderer` — DOM mutation functions
  - [x] 6.1 Implement `Renderer.renderBalance`, `Renderer.renderTransactionList`, and `Renderer.renderCategoryOptions`
    - `Renderer.renderBalance()`: compute sum of `Store.transactions`, call `Formatter.toMoney`, set `#balance-display` text
    - `Renderer.renderTransactionList()`: sort `Store.transactions` descending by `.date`; if empty, render a single list-item placeholder; otherwise for each transaction render an `<li>` containing name, `Formatter.toMoney(amount)`, category, `Formatter.toDisplayDate(date)`, and a delete `<button class="delete-btn" data-id="…">`
    - `Renderer.renderCategoryOptions()`: rebuild all `<option>` elements in the category `<select>` from `Store.categories`; preserve or reset to first option
    - `Renderer.showError(field, msg)`: inject a `<span class="field-error">` directly below `field`; `Renderer.clearErrors()`: remove all `.field-error` elements
    - _Requirements: 4.1, 4.2, 4.4, 4.5, 5.1, 5.4, 7.2_

  - [x] 6.2 Write property test for transaction list rendering (Properties 5, 7)
    - **Property 5: Transaction List Displays All Fields**
    - **Property 7: Transaction List Reverse Chronological Order**
    - **Validates: Requirements 4.1, 4.5**
    - In `tests/pbt.html`: for any non-empty transaction array, every rendered `<li>` contains name, formatted amount, category, display date; adjacent rows satisfy `date[i] >= date[i+1]`

  - [x] 6.3 Implement `Renderer.renderMonthlySummary` and `Renderer.applyTheme`
    - `Renderer.renderMonthlySummary()`: compute `groupByMonth(Store.transactions)` → map of `"YYYY-MM"` keys → `{ label, total }`; sort keys descending; if empty render a no-data message; otherwise render one row per month showing label and `Formatter.toMoney(total)`; wrap in `try/catch` and call `Renderer.showError` on failure
    - `groupByMonth(transactions)`: pure helper — group by `Formatter.toMonthKey(tx.date)`, sum amounts per key, attach `Formatter.toMonthLabel` label
    - `Renderer.applyTheme(theme)`: toggle `body.dark-mode` / `body.light-mode` CSS classes; update `#theme-toggle` `aria-label` attribute
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 9.1, 9.2_

  - [-] 6.4 Write property tests for `groupByMonth` (Properties 14, 15)
    - **Property 14: Monthly Grouping Correctness**
    - **Property 15: Monthly Summary Reverse Chronological Order**
    - **Validates: Requirements 8.1, 8.2, 8.3, 8.4**
    - In `tests/pbt.html`: for any transaction array, every transaction appears in exactly one bucket; bucket key equals `Formatter.toMonthKey(tx.date)`; bucket totals are correct sums; keys are sorted descending

  - [-] 6.5 Write property test for `Store.saveTheme` / `Renderer.applyTheme` (Property 16)
    - **Property 16: Theme Persistence Round-Trip**
    - **Validates: Requirements 9.3, 9.4**
    - In `tests/pbt.html`: for `'light'` and `'dark'`, `Store.saveTheme` + `Store.loadAll` returns the same value; `Renderer.applyTheme` adds the correct CSS class and removes the other

  - [ ] 6.6 Write property test for `Store.addCategory` / `Renderer.renderCategoryOptions` (Property 11)
    - **Property 11: Category Add Round-Trip**
    - **Validates: Requirements 7.2, 7.3**
    - In `tests/pbt.html`: for any valid category name, after `Store.addCategory` + `Store.saveCategories` + `Store.loadAll` + `Renderer.renderCategoryOptions`, the `<select>` contains an `<option>` with that value

- [~] 7. Checkpoint — verify all sub-modules in isolation
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 8. Implement `App.EventHandlers` and `App.init()` — wire everything together
  - [~] 8.1 Implement `App.Renderer.renderAll` master re-render
    - `Renderer.renderAll()` calls in order: `renderBalance()`, `renderTransactionList()`, `renderCategoryOptions()`, `ChartManager.update(Store.transactions, Store.categories)`, `renderMonthlySummary()`
    - _Requirements: 5.2, 5.3, 6.2, 6.3, 8.4, 10.2_

  - [~] 8.2 Implement `App.EventHandlers` — all event listeners
    - Transaction form `submit`: call `Renderer.clearErrors()`, validate name and amount, on any error call `Renderer.showError` for each failing field and return; on success call `Store.addTransaction`, `Store.saveTransactions`, `Renderer.renderAll`, reset the form to defaults
    - Transaction list delegated `click` on `.delete-btn`: read `data-id`, call `Store.deleteTransaction(id)`, `Store.saveTransactions`, `Renderer.renderAll`
    - Category form `submit`: call `Renderer.clearErrors()`, validate category name against `Store.categories`; if `Store.categories.length - 3 >= 10` show the limit-reached message and return; on success call `Store.addCategory`, `Store.saveCategories`, `Renderer.renderAll`, show confirmation message
    - Theme toggle `click`: compute new theme (toggle between `'light'` and `'dark'`), call `Store.saveTheme`, update `Store.theme`, call `Renderer.applyTheme`
    - Tab navigation `click` on `.tab-btn`: remove `active` class from all tab buttons, add `active` to clicked button, hide all `<section>` panels, show the panel matching `data-tab`
    - _Requirements: 2.1, 2.2, 3.3, 3.4, 3.5, 3.6, 4.3, 7.1, 7.4, 7.5, 7.6, 7.7, 9.1, 9.3_

  - [~] 8.3 Implement `App.init()` — bootstrap function
    - `App.init()`: call `Store.loadAll()`, apply saved theme via `Renderer.applyTheme(Store.theme)`, call `Renderer.renderAll()`, call `EventHandlers.bindAll()` (or wire events inline)
    - Call `App.init()` at the bottom of the IIFE, after all sub-modules are defined
    - _Requirements: 1.3, 2.3, 9.4, 9.5, 10.1_

- [ ] 9. Create `tests/unit.html` — example-based unit tests
  - [~] 9.1 Write example-based unit tests using `console.assert`
    - Empty transaction list shows `#transaction-list` placeholder message (Req 4.4)
    - Empty transactions hides canvas and shows `#chart-placeholder` (Req 6.5)
    - Empty transactions shows no-data message in monthly summary (Req 8.5)
    - No saved theme defaults to `'light'` mode (Req 9.5)
    - Adding a 11th custom category is blocked and shows the limit message (Req 7.6)
    - Successful category add shows a confirmation message (Req 7.7)
    - _Requirements: 4.4, 6.5, 8.5, 9.5, 7.6, 7.7_

- [~] 10. Final checkpoint — full integration verification
  - Ensure all tests pass, ask the user if questions arise.

---

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- All property tests live in `tests/pbt.html`; all example-based unit tests live in `tests/unit.html` — both are standalone HTML files loaded directly in a browser, with no build tool or test runner required
- Property tests use fast-check loaded from CDN; unit tests use plain `console.assert`
- `App.Renderer.renderAll()` is the single update path — all mutations go through it to guarantee UI consistency
- The static 13-color palette in `ChartManager` must contain all unique hex values to satisfy Property 10
- `groupByMonth` is a pure helper function defined inside the IIFE; it is not attached to a sub-module but is accessible from `Renderer.renderMonthlySummary`
- Default categories (`Food`, `Transport`, `Fun`) are hard-coded in `app.js`; only custom categories are stored in `ebv_categories`

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2"] },
    { "id": 1, "tasks": ["2.1"] },
    { "id": 2, "tasks": ["2.2", "2.3", "3.1", "4.1", "5.1"] },
    { "id": 3, "tasks": ["3.2", "4.2", "5.2", "6.1"] },
    { "id": 4, "tasks": ["6.2", "6.3"] },
    { "id": 5, "tasks": ["6.4", "6.5", "6.6"] },
    { "id": 6, "tasks": ["8.1"] },
    { "id": 7, "tasks": ["8.2"] },
    { "id": 8, "tasks": ["8.3"] },
    { "id": 9, "tasks": ["9.1"] }
  ]
}
```
