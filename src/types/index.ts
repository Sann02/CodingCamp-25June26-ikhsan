/**
 * Core TypeScript types and interfaces for the Expense Budget Visualizer.
 *
 * All entities are stored as flat JSON in localStorage under a single key.
 * Derived/computed types (CategorySummary, Alert) are never persisted.
 */

// ---------------------------------------------------------------------------
// Primitives
// ---------------------------------------------------------------------------

/** A universally unique identifier represented as a string (UUID v4 format). */
export type UUID = string;

/** The recurrence window for a budget period. */
export type PeriodType = "monthly" | "weekly";

// ---------------------------------------------------------------------------
// Period
// ---------------------------------------------------------------------------

/**
 * Represents a time window used to scope budgets and summaries.
 *
 * - `monthly` — calendar month containing `startDate`
 * - `weekly`  — 7-day window beginning on `startDate` (inclusive)
 */
export interface Period {
  type: PeriodType;
  /** ISO 8601 date string (YYYY-MM-DD) representing the start of the period. */
  startDate: string;
}

// ---------------------------------------------------------------------------
// Category
// ---------------------------------------------------------------------------

/**
 * A spending category used to group expenses and define budgets.
 *
 * Category names are unique across all categories (case-insensitive comparison).
 */
export interface Category {
  id: UUID;
  /** Human-readable label; unique (case-insensitive) across all categories. */
  name: string;
  /** `true` for the six system-seeded default categories; `false` for user-created ones. */
  isDefault: boolean;
  /** ISO 8601 timestamp of when this category was created. */
  createdAt: string;
}

// ---------------------------------------------------------------------------
// Expense
// ---------------------------------------------------------------------------

/**
 * A single monetary expense recorded by the user.
 *
 * @remarks
 * `amount` must be strictly greater than 0. Any expense with `amount <= 0`
 * is considered invalid and must be rejected by the validation layer before
 * reaching the store.
 */
export interface Expense {
  id: UUID;
  /**
   * The expense value in the user's local currency unit.
   *
   * @remarks amount must be > 0
   */
  amount: number;
  /** Reference to the {@link Category} this expense belongs to. */
  categoryId: UUID;
  /** ISO 8601 calendar date (YYYY-MM-DD) on which the expense occurred. */
  date: string;
  /** Optional free-text note about the expense; matched case-insensitively in filters. */
  description?: string;
  /** ISO 8601 timestamp of when this record was first created. */
  createdAt: string;
  /** ISO 8601 timestamp of the most recent edit. Equals `createdAt` on creation. */
  updatedAt: string;
}

// ---------------------------------------------------------------------------
// Budget
// ---------------------------------------------------------------------------

/**
 * A spending limit for a specific category over a recurring period.
 *
 * At most one Budget may exist per `(categoryId, periodType)` pair.
 *
 * @remarks
 * `amount` must be strictly greater than 0. Any budget with `amount <= 0`
 * is considered invalid and must be rejected by the validation layer before
 * reaching the store.
 */
export interface Budget {
  id: UUID;
  /** Reference to the {@link Category} this budget constrains. */
  categoryId: UUID;
  /** Determines whether this limit resets monthly or weekly. */
  periodType: PeriodType;
  /**
   * The maximum allowed spending (exclusive upper bound triggers an alert at 100 %).
   *
   * @remarks amount must be > 0
   */
  amount: number;
  /** ISO 8601 timestamp of when this record was first created. */
  createdAt: string;
  /** ISO 8601 timestamp of the most recent edit. Equals `createdAt` on creation. */
  updatedAt: string;
}

// ---------------------------------------------------------------------------
// CategorySummary (derived — never persisted)
// ---------------------------------------------------------------------------

/**
 * Aggregated spending and budget information for a single category over a period.
 *
 * Computed on-demand by `SummaryEngine`; never written to localStorage.
 */
export interface CategorySummary {
  categoryId: UUID;
  /** Resolved display name from the corresponding {@link Category}. */
  categoryName: string;
  /** Sum of all in-period expense amounts for this category. */
  totalSpent: number;
  /** The budget limit for this category, or `null` if no budget is defined. */
  budgetAmount: number | null;
  /**
   * `budgetAmount - totalSpent`, or `null` if no budget is defined.
   * A negative value indicates overspending.
   */
  remaining: number | null;
  /**
   * `true` when `totalSpent > budgetAmount`.
   * Always `false` when no budget is defined.
   */
  isOverBudget: boolean;
}

// ---------------------------------------------------------------------------
// Alert (derived — never persisted)
// ---------------------------------------------------------------------------

/**
 * A transient notification generated by `AlertEngine` when a spending threshold
 * is crossed at the moment an expense is added.
 *
 * - `"threshold_reached"` — spending has reached ≥ 80 % but < 100 % of the budget.
 * - `"budget_exceeded"`   — spending has reached ≥ 100 % of the budget.
 */
export interface Alert {
  type: "threshold_reached" | "budget_exceeded";
  /** The category whose budget threshold was crossed. */
  categoryId: UUID;
  /** Resolved display name for use in notification messages. */
  categoryName: string;
  /** Total in-period spending after the triggering expense was included. */
  totalSpent: number;
  /** The budget limit that was approached or exceeded. */
  budgetAmount: number;
}

// ---------------------------------------------------------------------------
// ExpenseFilters
// ---------------------------------------------------------------------------

/**
 * A set of optional filter criteria for querying expenses.
 *
 * Filters are applied as a conjunction (AND): an expense must satisfy every
 * provided filter to appear in the result. Omitted fields are ignored.
 */
export interface ExpenseFilters {
  /** Restrict results to expenses belonging to this category. */
  categoryId?: UUID;
  /** Inclusive lower bound (ISO 8601 date YYYY-MM-DD). */
  dateFrom?: string;
  /** Inclusive upper bound (ISO 8601 date YYYY-MM-DD). */
  dateTo?: string;
  /** Case-insensitive substring matched against `Expense.description`. */
  keyword?: string;
}

// ---------------------------------------------------------------------------
// AppData (root persisted structure)
// ---------------------------------------------------------------------------

/**
 * The root data envelope written to and read from localStorage.
 *
 * All entity collections are ID-keyed records for O(1) lookup and
 * immutable-style updates (replace object by key).
 */
export interface AppData {
  /** All categories, keyed by {@link UUID}. */
  categories: Record<UUID, Category>;
  /** All expenses, keyed by {@link UUID}. */
  expenses: Record<UUID, Expense>;
  /** All budgets, keyed by {@link UUID}. */
  budgets: Record<UUID, Budget>;
  /**
   * Monotonically increasing integer used for future migrations.
   * Current schema version: `1`.
   */
  schemaVersion: number;
}

// ---------------------------------------------------------------------------
// ValidationResult
// ---------------------------------------------------------------------------

/**
 * A discriminated union representing the outcome of a validation operation.
 *
 * @typeParam T - The type of the successfully validated value.
 *
 * @example
 * ```typescript
 * const result: ValidationResult<Expense> = validateExpense(input);
 * if (result.ok) {
 *   store.addExpense(result.value);
 * } else {
 *   showErrors(result.errors);
 * }
 * ```
 */
export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; errors: string[] };
