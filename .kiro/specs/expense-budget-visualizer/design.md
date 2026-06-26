# Design Document — Expense & Budget Visualizer

## Overview

The Expense & Budget Visualizer is a fully client-side single-page web application for logging personal expenses and visualizing spending patterns. It runs by opening `index.html` directly in a browser — no server, no build step, no package manager. All state is persisted in the browser's `localStorage`.

The application is delivered as exactly three files:

```
expense-budget-visualizer/
├── index.html        ← single HTML shell, all markup
├── css/
│   └── style.css     ← all styles, including theme variables
└── js/
    └── app.js        ← all application logic
```

Chart.js is loaded from a CDN `<script>` tag; no other external dependency is introduced.

### High-Level User Flow

```
Open index.html
      │
      ▼
Load saved theme → apply CSS class on <body>
      │
      ▼
Load transactions + categories from localStorage
      │
      ▼
Render: Balance bar │ Nav tabs │ Active section
                         │
               ┌─────────┼──────────────┐
               ▼         ▼              ▼
          Transactions  Chart      Monthly Summary
          + Form
```

---

## Architecture

The application follows a **single-file, module-pattern architecture**. All code lives in `js/app.js`, organized as a plain-JavaScript namespace object (`App`) with clearly separated sub-modules. No ES module syntax (`import`/`export`) is used to avoid requiring a server for CORS reasons; instead an IIFE (Immediately Invoked Function Expression) wraps everything to avoid polluting the global scope.

```
App (IIFE / global object)
├── Store          — localStorage read/write, in-memory state
├── Validator      — pure validation functions (no side-effects)
├── Formatter      — pure formatting helpers (currency, date, YYYY-MM)
├── Renderer       — DOM mutation functions (read state, update DOM)
├── ChartManager   — Chart.js instance lifecycle
├── EventHandlers  — all addEventListener wiring
└── init()         — bootstrap: load data, bind events, first render
```

This strict separation keeps pure functions (Validator, Formatter, Store data transforms) isolated and directly testable without a DOM.

### Data Flow

```
User Action (form submit / delete / toggle)
        │
        ▼
EventHandlers → Validator (validate input)
        │              │ invalid → show inline error, stop
        │ valid
        ▼
Store.mutate() → write to localStorage
        │
        ▼
Renderer.renderAll() → update DOM (list, balance, chart, monthly)
```

All UI updates go through `Renderer.renderAll()` — a single function that re-derives every visible piece of UI from the in-memory state array. This makes the application trivially consistent: there is only one path from state to UI.

---

## Components and Interfaces

### Store

```js
// In-memory arrays (source of truth for current session)
App.Store.transactions  // Transaction[]
App.Store.categories    // string[]
App.Store.theme         // 'light' | 'dark'

// Methods
App.Store.loadAll()            // read localStorage → populate arrays
App.Store.saveTransactions()   // write transactions → localStorage
App.Store.saveCategories()     // write categories → localStorage
App.Store.saveTheme()          // write theme → localStorage

// Pure transform helpers (no side-effects, easily testable)
App.Store.addTransaction(tx)          // → Transaction[]
App.Store.deleteTransaction(id)       // → Transaction[]
App.Store.addCategory(name)           // → string[]
```

### Validator

All functions are pure: they take plain values and return `{ valid: boolean, error?: string }`.

```js
App.Validator.validateName(name)          // non-empty, ≤100 chars
App.Validator.validateAmount(rawString)   // numeric, >0, ≤999999999.99, ≤2dp
App.Validator.validateCategoryName(name, existing[])
    // non-empty, ≤50 chars, not whitespace-only, no duplicate (case-insensitive)
```

### Formatter

Pure functions:

```js
App.Formatter.toMoney(number)     // → "1,234.56" (2 dp, comma thousands)
App.Formatter.toMonthKey(isoDate) // → "YYYY-MM"
App.Formatter.toMonthLabel(key)   // → "June 2025"
App.Formatter.toDisplayDate(iso)  // → "25 Jun 2025"
```

### Renderer

```js
App.Renderer.renderAll()              // master re-render, calls all below
App.Renderer.renderBalance()          // update balance bar text
App.Renderer.renderTransactionList()  // rebuild transaction list DOM
App.Renderer.renderChart()            // update/create Chart.js pie chart
App.Renderer.renderMonthlySummary()   // rebuild monthly summary DOM
App.Renderer.renderCategoryOptions()  // rebuild <select> options
App.Renderer.applyTheme(theme)        // add/remove class on <body>
App.Renderer.showError(field, msg)    // insert inline error under field
App.Renderer.clearErrors()            // remove all inline errors
```

### ChartManager

Holds the single Chart.js instance. Prevents creating duplicate canvas contexts.

```js
App.ChartManager.chart  // Chart instance or null

App.ChartManager.buildChartData(transactions, categories)
    // → { labels, data, backgroundColor } — pure, testable
App.ChartManager.update(transactions, categories)
    // show/hide canvas, create or update Chart instance
```

### EventHandlers

Wired once at `App.init()`:

| Event | Element | Handler |
|---|---|---|
| `submit` | `#transaction-form` | validate → add → save → renderAll |
| `click` | `.delete-btn` (delegated on list) | delete → save → renderAll |
| `submit` | `#category-form` | validate → add → save → renderAll |
| `click` | `#theme-toggle` | toggle theme → save → applyTheme |
| `click` | `.tab-btn` | show/hide section panels |

### HTML Structure (index.html)

```html
<body class="light-mode">  <!-- or dark-mode -->

  <!-- Fixed top bar -->
  <header id="balance-bar">
    <span id="balance-display">$0.00</span>
    <button id="theme-toggle" aria-label="Switch to dark mode">🌙</button>
  </header>

  <!-- Tab navigation -->
  <nav id="main-nav">
    <button class="tab-btn active" data-tab="transactions">Transactions</button>
    <button class="tab-btn" data-tab="chart">Chart</button>
    <button class="tab-btn" data-tab="monthly">Monthly</button>
    <button class="tab-btn" data-tab="categories">Categories</button>
  </nav>

  <!-- Main content panels -->
  <main>
    <section id="tab-transactions">
      <form id="transaction-form">…</form>
      <ul id="transaction-list">…</ul>
    </section>
    <section id="tab-chart" hidden>
      <canvas id="spending-chart"></canvas>
      <p id="chart-placeholder" hidden>No spending data yet.</p>
    </section>
    <section id="tab-monthly" hidden>
      <div id="monthly-summary">…</div>
    </section>
    <section id="tab-categories" hidden>
      <form id="category-form">…</form>
      <ul id="category-list">…</ul>
    </section>
  </main>

  <!-- CDN -->
  <script src="https://cdn.jsdelivr.net/npm/chart.js@4/dist/chart.umd.min.js"></script>
  <script src="js/app.js"></script>
</body>
```

---

## Data Models

### Transaction

```js
{
  id:       string,   // crypto.randomUUID() or Date.now().toString()
  name:     string,   // 1–100 chars, item name
  amount:   number,   // positive float, ≤999999999.99, stored as JS number
  category: string,   // must match a known category
  date:     string    // ISO 8601 date string, e.g. "2025-06-25T14:30:00.000Z"
}
```

### Category list

```js
// Stored as a flat array of strings in localStorage
["Food", "Transport", "Fun", "Custom1", ...]
// Default categories always present; custom categories appended
// Maximum 10 custom categories (13 total with defaults)
```

### LocalStorage Keys

| Key | Value | Notes |
|---|---|---|
| `ebv_transactions` | `JSON.stringify(Transaction[])` | Full transaction array |
| `ebv_categories` | `JSON.stringify(string[])` | Custom category names only |
| `ebv_theme` | `"light"` or `"dark"` | Theme preference |

The default categories (`Food`, `Transport`, `Fun`) are hard-coded in `app.js`; only custom categories are persisted separately. On load, the runtime list is `defaults.concat(storedCustom)`.

### Monthly Summary Aggregation

```js
// Derived structure — never stored, always computed from transactions
{
  "2025-06": { label: "June 2025",  total: 123.45 },
  "2025-05": { label: "May 2025",   total: 67.89 },
  ...
}
// Sorted descending by key (YYYY-MM string comparison works for same century)
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

The pure functions in `Validator`, `Formatter`, `Store` (transform helpers), and `ChartManager.buildChartData` are the primary targets for property-based testing. DOM-dependent behavior is covered by example-based unit tests.

The recommended PBT library is **[fast-check](https://github.com/dubzzz/fast-check)** (loaded via CDN or a simple test HTML page), which runs in plain browser JavaScript without a build step.

---

### Property 1: Transaction Persistence Round-Trip

*For any* array of valid transactions saved to LocalStorage via `Store.saveTransactions()`, subsequently calling `Store.loadAll()` SHALL return a transaction array that is deeply equal to the saved array (same IDs, names, amounts, categories, and dates in the same order).

**Validates: Requirements 2.1, 2.2, 2.3**

---

### Property 2: Valid Transaction Input Is Accepted

*For any* non-empty item name (1–100 non-whitespace-containing characters) and any positive numeric amount (0 < amount ≤ 999,999,999.99, up to 2 decimal places) and any non-empty category string, `Validator.validateName` and `Validator.validateAmount` SHALL both return `{ valid: true }`, and calling `Store.addTransaction` with those values SHALL increase the transaction array length by exactly 1.

**Validates: Requirements 3.3, 5.1**

---

### Property 3: Invalid Amount Inputs Are Rejected

*For any* amount value that is zero, negative, non-numeric (e.g. a random non-numeric string), or greater than 999,999,999.99, `Validator.validateAmount` SHALL return `{ valid: false }` and the transaction list SHALL remain unchanged.

**Validates: Requirements 3.4, 3.5**

---

### Property 4: Empty or Whitespace Name Is Rejected

*For any* string composed entirely of whitespace characters (including the empty string), `Validator.validateName` SHALL return `{ valid: false }` and the transaction list SHALL remain unchanged.

**Validates: Requirements 3.4**

---

### Property 5: Transaction List Displays All Fields

*For any* non-empty transaction array, the rendered HTML for each transaction row SHALL contain the item name, the amount formatted to exactly 2 decimal places, the category, and the display date, derived via `Formatter.toMoney` and `Formatter.toDisplayDate`.

**Validates: Requirements 4.1**

---

### Property 6: Delete Removes Exactly the Targeted Transaction

*For any* transaction list containing at least one transaction, after calling `Store.deleteTransaction(id)` for a valid ID present in the list, the resulting array SHALL contain every original transaction except the one with that ID, preserving the relative order of all remaining transactions, and the length SHALL decrease by exactly 1.

**Validates: Requirements 4.3**

---

### Property 7: Transaction List Reverse Chronological Order

*For any* list of transactions with distinct ISO date strings, the order produced by the rendering sort SHALL be descending by date (most recent first): for every pair of adjacent transactions (i, i+1) in the rendered output, `date[i] >= date[i+1]`.

**Validates: Requirements 4.5**

---

### Property 8: Balance Calculation Correctness

*For any* array of transactions (including the empty array), `Formatter.toMoney(transactions.reduce((s, t) => s + t.amount, 0))` SHALL equal the string shown in the Balance_Display, and for the empty array the result SHALL be `"0.00"`.

**Validates: Requirements 5.1, 5.2, 5.3**

---

### Property 9: Pie Chart Data Proportions Are Correct

*For any* non-empty transaction array grouped by category, `ChartManager.buildChartData` SHALL produce a dataset where each category's `data` value equals `(categorySum / totalSum) * 100` (within floating-point tolerance), and the sum of all `data` values SHALL equal 100 (within floating-point tolerance).

**Validates: Requirements 6.1, 6.2, 6.3**

---

### Property 10: Pie Chart Colors Are Distinct Per Category

*For any* list of category labels of length 1 to 13 (3 defaults + up to 10 custom), `ChartManager.buildChartData` SHALL produce a `backgroundColor` array where all color values are unique (no two categories share the same color string).

**Validates: Requirements 6.4**

---

### Property 11: Category Add Round-Trip

*For any* valid category name (1–50 non-whitespace-only characters), calling `Store.addCategory(name)` then `Store.saveCategories()` then `Store.loadAll()` SHALL result in the categories array containing that name, and the `<select>` options rendered by `Renderer.renderCategoryOptions()` SHALL include an option with that value.

**Validates: Requirements 7.2, 7.3**

---

### Property 12: Duplicate Category Is Rejected (Case-Insensitive)

*For any* existing category name (including the three defaults), `Validator.validateCategoryName` SHALL return `{ valid: false }` for any string that is equal to that name under case-insensitive Unicode comparison (e.g., "food", "FOOD", "FoOd" all duplicate "Food"), and the categories array SHALL remain unchanged.

**Validates: Requirements 7.5**

---

### Property 13: Whitespace-Only Category Name Is Rejected

*For any* string composed entirely of whitespace characters or the empty string, `Validator.validateCategoryName` SHALL return `{ valid: false }` and the categories array SHALL remain unchanged.

**Validates: Requirements 7.4**

---

### Property 14: Monthly Grouping Correctness

*For any* array of transactions with varying ISO date strings, `groupByMonth(transactions)` SHALL produce a map where:
- Every transaction appears in exactly one bucket
- The bucket key for each transaction equals `Formatter.toMonthKey(transaction.date)`
- Each bucket's `total` equals the sum of `amount` for all transactions in that bucket

**Validates: Requirements 8.1, 8.2, 8.4**

---

### Property 15: Monthly Summary Reverse Chronological Order

*For any* groupByMonth result with two or more distinct YYYY-MM keys, the array of keys returned by the ordering function SHALL be sorted in descending lexicographic order (which equals reverse chronological for YYYY-MM strings): for every adjacent pair (keys[i], keys[i+1]), `keys[i] >= keys[i+1]`.

**Validates: Requirements 8.3**

---

### Property 16: Theme Persistence Round-Trip

*For any* theme value in `{ "light", "dark" }`, calling `Store.saveTheme(theme)` then `Store.loadAll()` SHALL return the same theme value, and `Renderer.applyTheme(theme)` SHALL add the corresponding CSS class (`light-mode` or `dark-mode`) to `<body>` and remove the other.

**Validates: Requirements 9.3, 9.4**

---

## Error Handling

| Scenario | Detection | User Feedback |
|---|---|---|
| `localStorage.setItem` throws (quota exceeded, private browsing) | try/catch in `Store.saveTransactions` / `saveCategories` / `saveTheme` | Inline error banner below the relevant form |
| `localStorage.getItem` + `JSON.parse` throws on load | try/catch in `Store.loadAll` | Inline error banner at top of page |
| Form submission with invalid fields | `Validator` returns `{ valid: false }` | Error message injected directly below the offending field via `Renderer.showError` |
| Category limit reached (10 custom) | check in `validateCategoryName` or pre-check in EventHandlers | Informational message in category section |
| Duplicate category | `Validator.validateCategoryName` | Error message below category input |
| Chart.js not loaded (CDN failure) | `typeof Chart === 'undefined'` check in `ChartManager.update` | Text fallback message in chart section |

Error messages are always cleared (`Renderer.clearErrors()`) before each new form submission attempt, so stale errors never accumulate.

---

## Testing Strategy

### PBT Applicability Assessment

This feature contains several **pure functions** (Validator, Formatter, Store transform helpers, ChartManager.buildChartData, groupByMonth) that are well-suited for property-based testing. DOM-bound rendering logic is tested with example-based unit tests.

### Property-Based Tests (fast-check)

Each property from the Correctness Properties section maps to one PBT test run with **minimum 100 iterations**. Tests are written in a standalone `tests/pbt.html` file that loads fast-check from CDN and the pure modules extracted from `app.js`.

Tag format used in comments: `// Feature: expense-budget-visualizer, Property N: <property_text>`

| Property | Function Under Test | fast-check Arbitraries |
|---|---|---|
| P1 – Persistence round-trip | `Store.saveTransactions` + `Store.loadAll` | `fc.array(fc.record({id, name, amount, category, date}))` |
| P2 – Valid input accepted | `Validator.validateName`, `Validator.validateAmount`, `Store.addTransaction` | `fc.string({minLength:1})`, `fc.float({min:0.01,max:999999999.99})` |
| P3 – Invalid amount rejected | `Validator.validateAmount` | `fc.oneof(fc.constant(0), fc.float({max:0}), fc.string())` |
| P4 – Whitespace name rejected | `Validator.validateName` | `fc.stringOf(fc.constantFrom(' ','\t','\n'))` |
| P5 – List renders all fields | `Renderer.renderTransactionList` (DOM check) | `fc.array(transactionArb, {minLength:1})` |
| P6 – Delete removes target | `Store.deleteTransaction` | `fc.array(transactionArb, {minLength:1})`, pick random index |
| P7 – Reverse chron order | sort function in Renderer | `fc.array(transactionArb, {minLength:2})` with shuffled dates |
| P8 – Balance calculation | `Formatter.toMoney` + reduce | `fc.array(fc.float({min:0.01}))` |
| P9 – Chart proportions | `ChartManager.buildChartData` | `fc.array(transactionArb, {minLength:1})` |
| P10 – Distinct colors | `ChartManager.buildChartData` | `fc.array(fc.string(), {minLength:1, maxLength:13})` |
| P11 – Category add round-trip | `Store.addCategory` + `Store.saveCategories` + `Store.loadAll` | `fc.string({minLength:1, maxLength:50})` (filtered non-whitespace) |
| P12 – Duplicate rejected | `Validator.validateCategoryName` | `fc.string()` + case variants via `fc.constantFrom(upper, lower, mixed)` |
| P13 – Whitespace category rejected | `Validator.validateCategoryName` | `fc.stringOf(fc.constantFrom(' ','\t','\n'))` |
| P14 – Monthly grouping | `groupByMonth` | `fc.array(transactionArb)` with random ISO dates |
| P15 – Monthly order | monthly sort function | `fc.array(transactionArb)` spanning multiple months |
| P16 – Theme round-trip | `Store.saveTheme` + `Store.loadAll` + `Renderer.applyTheme` | `fc.constantFrom('light', 'dark')` |

### Example-Based Unit Tests

Written in `tests/unit.html` (no test runner required, uses `console.assert`):

- Empty transaction list shows placeholder message (Req 4.4)
- Empty chart shows placeholder, not canvas (Req 6.5)
- Empty monthly summary shows no-data message (Req 8.5)
- No saved theme defaults to light mode (Req 9.5)
- Category limit at 10 blocks add (Req 7.6)
- Confirmation message appears after successful category add (Req 7.7)

### Smoke / Structural Tests

Manual checklist run in-browser before release:

- Three files exist at expected paths, no extras
- CDN `<script>` tag present for Chart.js
- `position: fixed; top: 0` on `#balance-bar`
- `overflow: scroll` or `auto` on `#transaction-list`
- Base font-size ≥ 14px in CSS
- WCAG AA contrast verified with browser accessibility panel (both light and dark modes)
- Responsive layout tested at 320 px, 768 px, 1920 px viewport widths

### Integration Tests

Manual in-browser scenarios:

- Add 50 transactions, reload page — all appear (Req 2.3)
- Delete all transactions, reload — empty state shown (Req 4.4, 6.5)
- Toggle theme, reload — theme persists (Req 9.4)
- Simulate localStorage quota error — error banner appears (Req 2.1)
- Resize from 320 px to 1920 px — no horizontal scroll at any width (Req 10.5)

### CSS / Theme

- CSS custom properties (variables) on `:root` and `body.dark-mode` override values for dark theme
- All color pairs (foreground/background) defined as paired variables to make contrast auditing straightforward
- Chart.js `plugins.legend` configured to use the same color scheme; chart colors are defined as a static palette array in `ChartManager` — sufficient for up to 13 categories
- Theme switch applies a CSS class on `<body>` and uses a `transition: background-color 0.3s, color 0.3s` rule to satisfy the 300 ms requirement (Req 9.2)
