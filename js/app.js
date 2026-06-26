/**
 * Expense & Budget Visualizer — js/app.js
 *
 * All application logic lives inside this IIFE to avoid polluting the global
 * scope. Sub-modules (Store, Validator, Formatter, Renderer, ChartManager,
 * EventHandlers) are attached to the returned App object.
 */
const App = (function () {

  // ─────────────────────────────────────────────────────────────────────────
  // App.Store — localStorage CRUD and in-memory state
  // ─────────────────────────────────────────────────────────────────────────
  const Store = {};

  /** Hard-coded default categories that are never persisted separately. */
  Store.DEFAULT_CATEGORIES = ['Food', 'Transport', 'Fun'];

  /** In-memory state (source of truth for the current session). */
  Store.transactions = [];  // Transaction[]
  Store.categories   = Store.DEFAULT_CATEGORIES.slice(); // string[] — defaults + custom
  Store.theme        = 'light'; // 'light' | 'dark'

  /**
   * Read all persisted data from localStorage and populate the in-memory
   * arrays. On a JSON parse error, show a load-failure message via
   * Renderer.showError (if Renderer is already available).
   *
   * Requirements: 2.3, 2.4, 9.4
   */
  Store.loadAll = function () {
    // --- transactions ---
    try {
      const raw = localStorage.getItem('ebv_transactions');
      Store.transactions = raw ? JSON.parse(raw) : [];
    } catch (err) {
      Store.transactions = [];
      if (App.Renderer && App.Renderer.showError) {
        App.Renderer.showError(null, 'Could not load saved transactions. Data may be corrupted.');
      }
    }

    // --- custom categories ---
    try {
      const raw = localStorage.getItem('ebv_categories');
      const storedCustom = raw ? JSON.parse(raw) : [];
      // Runtime list = defaults + custom (custom stored separately)
      Store.categories = Store.DEFAULT_CATEGORIES.concat(storedCustom);
    } catch (err) {
      Store.categories = Store.DEFAULT_CATEGORIES.slice();
      if (App.Renderer && App.Renderer.showError) {
        App.Renderer.showError(null, 'Could not load saved categories. Using defaults.');
      }
    }

    // --- theme ---
    try {
      const raw = localStorage.getItem('ebv_theme');
      Store.theme = raw ? JSON.parse(raw) : 'light';
    } catch (err) {
      Store.theme = 'light';
      if (App.Renderer && App.Renderer.showError) {
        App.Renderer.showError(null, 'Could not load saved theme preference. Defaulting to light mode.');
      }
    }
  };

  /**
   * Persist the current transactions array to localStorage.
   * On write failure, display a save-failure message.
   *
   * Requirements: 2.1, 2.2
   */
  Store.saveTransactions = function () {
    try {
      localStorage.setItem('ebv_transactions', JSON.stringify(Store.transactions));
    } catch (err) {
      if (App.Renderer && App.Renderer.showError) {
        App.Renderer.showError(null, 'Could not save transactions. Your data may not persist after reload.');
      }
    }
  };

  /**
   * Persist only the custom categories (everything after the 3 defaults) to
   * localStorage. On write failure, display a save-failure message.
   *
   * Requirements: 7.3
   */
  Store.saveCategories = function () {
    try {
      // Only persist custom categories — defaults are hard-coded in app.js
      const custom = Store.categories.slice(Store.DEFAULT_CATEGORIES.length);
      localStorage.setItem('ebv_categories', JSON.stringify(custom));
    } catch (err) {
      if (App.Renderer && App.Renderer.showError) {
        App.Renderer.showError(null, 'Could not save categories. Your changes may not persist after reload.');
      }
    }
  };

  /**
   * Persist the current theme preference to localStorage.
   * On write failure, display a save-failure message.
   *
   * Requirements: 9.3
   */
  Store.saveTheme = function () {
    try {
      localStorage.setItem('ebv_theme', JSON.stringify(Store.theme));
    } catch (err) {
      if (App.Renderer && App.Renderer.showError) {
        App.Renderer.showError(null, 'Could not save theme preference. Your choice may not persist after reload.');
      }
    }
  };

  // ── Pure transform helpers ────────────────────────────────────────────────
  // These return new arrays and never mutate Store state directly.
  // The caller is responsible for reassigning the relevant Store property.

  /**
   * Returns a new array with `tx` appended. Does NOT mutate Store.transactions.
   *
   * @param {Object} tx - Transaction object { id, name, amount, category, date }
   * @returns {Array} New transaction array with tx appended.
   *
   * Requirements: 3.3
   */
  Store.addTransaction = function (tx) {
    return Store.transactions.concat([tx]);
  };

  /**
   * Returns a new array with the transaction matching `id` removed.
   * Does NOT mutate Store.transactions. Preserves relative order of all others.
   *
   * @param {string} id - The id of the transaction to remove.
   * @returns {Array} New transaction array without the targeted transaction.
   *
   * Requirements: 4.3
   */
  Store.deleteTransaction = function (id) {
    return Store.transactions.filter(function (tx) {
      return tx.id !== id;
    });
  };

  /**
   * Returns a new array with `name` appended. Does NOT mutate Store.categories.
   *
   * @param {string} name - New category name.
   * @returns {Array} New categories array with name appended.
   *
   * Requirements: 7.2, 7.3
   */
  Store.addCategory = function (name) {
    return Store.categories.concat([name]);
  };


  // ─────────────────────────────────────────────────────────────────────────
  // App.Validator — pure validation functions (stub — implemented in task 3.1)
  // ─────────────────────────────────────────────────────────────────────────
  const Validator = {};

  /**
   * Validate item name.
   * - Returns { valid: false, error: '…' } when name is empty or whitespace-only.
   * - Returns { valid: false, error: '…' } when name exceeds 100 chars.
   * - Otherwise returns { valid: true }.
   *
   * Requirements: 3.4, 3.5
   *
   * @param {string} name
   * @returns {{ valid: boolean, error?: string }}
   */
  Validator.validateName = function (name) {
    if (!name || name.trim().length === 0) {
      return { valid: false, error: 'Name is required.' };
    }
    if (name.length > 100) {
      return { valid: false, error: 'Name must be 100 characters or fewer.' };
    }
    return { valid: true };
  };

  /**
   * Validate a numeric amount string.
   * - Returns { valid: false, error: '…' } when the parsed value is NaN, zero,
   *   negative, greater than 999,999,999.99, or has more than 2 decimal places.
   * - Otherwise returns { valid: true }.
   *
   * Requirements: 3.4, 3.5
   *
   * @param {string} rawString
   * @returns {{ valid: boolean, error?: string }}
   */
  Validator.validateAmount = function (rawString) {
    var value = parseFloat(rawString);
    if (isNaN(value)) {
      return { valid: false, error: 'Amount must be a valid number.' };
    }
    if (value <= 0) {
      return { valid: false, error: 'Amount must be greater than zero.' };
    }
    if (value > 999999999.99) {
      return { valid: false, error: 'Amount must not exceed 999,999,999.99.' };
    }
    var decimalPart = (rawString.split('.')[1] || '');
    if (decimalPart.length > 2) {
      return { valid: false, error: 'Amount must have at most 2 decimal places.' };
    }
    return { valid: true };
  };

  /**
   * Validate a new category name.
   * - Returns { valid: false, error: '…' } when name is empty or whitespace-only.
   * - Returns { valid: false, error: '…' } when name exceeds 50 chars.
   * - Returns { valid: false, error: '…' } when name matches any element of
   *   `existing` (case-insensitive comparison).
   * - Otherwise returns { valid: true }.
   *
   * Requirements: 7.4, 7.5
   *
   * @param {string} name
   * @param {string[]} existing
   * @returns {{ valid: boolean, error?: string }}
   */
  Validator.validateCategoryName = function (name, existing) {
    if (!name || name.trim().length === 0) {
      return { valid: false, error: 'Category name is required.' };
    }
    if (name.length > 50) {
      return { valid: false, error: 'Category name must be 50 characters or fewer.' };
    }
    var nameLower = name.toLowerCase();
    var isDuplicate = existing.some(function (cat) {
      return cat.toLowerCase() === nameLower;
    });
    if (isDuplicate) {
      return { valid: false, error: 'A category with that name already exists.' };
    }
    return { valid: true };
  };


  // ─────────────────────────────────────────────────────────────────────────
  // App.Formatter — pure formatting helpers (stub — implemented in task 4.1)
  // ─────────────────────────────────────────────────────────────────────────
  const Formatter = {};

  /**
   * Format a number to a money string with 2 decimal places and comma
   * thousands separators (e.g. 1234.5 → "1,234.50", 0 → "0.00").
   *
   * Requirements: 4.1, 5.1
   */
  Formatter.toMoney = function (number) {
    var fixed = Number(number).toFixed(2);
    var parts = fixed.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return parts[0] + '.' + parts[1];
  };

  /**
   * Extract the "YYYY-MM" prefix from an ISO 8601 date string.
   * Works for both date-only ("2025-06-25") and full timestamps
   * ("2025-06-25T14:30:00.000Z").
   *
   * Requirements: 8.1
   */
  Formatter.toMonthKey = function (isoDate) {
    return isoDate.slice(0, 7);
  };

  /**
   * Convert a "YYYY-MM" key to a human-readable "Month YYYY" label
   * (e.g. "2025-06" → "June 2025").
   * Uses day 02 to avoid DST edge cases near month boundaries.
   *
   * Requirements: 8.1
   */
  Formatter.toMonthLabel = function (key) {
    var date = new Date(key + '-02');
    return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(date);
  };

  /**
   * Convert an ISO 8601 date string to "DD Mon YYYY" display format
   * (e.g. "2025-06-25T14:30:00.000Z" → "25 Jun 2025").
   *
   * Requirements: 4.1
   */
  Formatter.toDisplayDate = function (iso) {
    var date = new Date(iso);
    return new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    }).format(date);
  };


  // ─────────────────────────────────────────────────────────────────────────
  // groupByMonth — pure helper (not attached to any sub-module)
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Group an array of transactions by month, summing amounts per month key.
   *
   * @param {Array} transactions - Array of Transaction objects.
   * @returns {Object} Map of "YYYY-MM" keys → { label: string, total: number }
   *
   * Requirements: 8.1, 8.2, 8.4
   */
  function groupByMonth(transactions) {
    var result = {};
    transactions.forEach(function (tx) {
      var key = Formatter.toMonthKey(tx.date);
      if (!result[key]) {
        result[key] = {
          label: Formatter.toMonthLabel(key),
          total: 0
        };
      }
      result[key].total += tx.amount;
    });
    return result;
  }


  // ─────────────────────────────────────────────────────────────────────────
  // App.Renderer — DOM mutation functions (stub — implemented in tasks 6.x)
  // ─────────────────────────────────────────────────────────────────────────
  const Renderer = {};

  /**
   * Compute the sum of all transactions and display it in #balance-display.
   * Requirements: 5.1, 5.2, 5.3
   */
  Renderer.renderBalance = function () {
    var sum = Store.transactions.reduce(function (s, tx) {
      return s + tx.amount;
    }, 0);
    var el = document.getElementById('balance-display');
    if (el) {
      el.textContent = '$' + Formatter.toMoney(sum);
    }
  };

  /**
   * Rebuild the transaction list DOM.
   * - Sort a copy of Store.transactions descending by date (most recent first).
   * - If empty, render a single placeholder list item.
   * - Otherwise render one <li> per transaction with spans for name, amount,
   *   category, date, and a delete button.
   * Requirements: 4.1, 4.2, 4.4, 4.5
   */
  Renderer.renderTransactionList = function () {
    var list = document.getElementById('transaction-list');
    if (!list) return;

    // Clear current content
    list.innerHTML = '';

    if (Store.transactions.length === 0) {
      var placeholder = document.createElement('li');
      placeholder.className = 'placeholder';
      placeholder.textContent = 'No transactions yet.';
      list.appendChild(placeholder);
      return;
    }

    // Sort a copy descending by date string (ISO strings compare correctly)
    var sorted = Store.transactions.slice().sort(function (a, b) {
      return b.date.localeCompare(a.date);
    });

    sorted.forEach(function (tx) {
      var li = document.createElement('li');
      li.className = 'transaction-item';

      var nameSpan = document.createElement('span');
      nameSpan.className = 'tx-name';
      nameSpan.textContent = tx.name;

      var amountSpan = document.createElement('span');
      amountSpan.className = 'tx-amount';
      amountSpan.textContent = '$' + Formatter.toMoney(tx.amount);

      var categorySpan = document.createElement('span');
      categorySpan.className = 'tx-category';
      categorySpan.textContent = tx.category;

      var dateSpan = document.createElement('span');
      dateSpan.className = 'tx-date';
      dateSpan.textContent = Formatter.toDisplayDate(tx.date);

      var deleteBtn = document.createElement('button');
      deleteBtn.className = 'delete-btn';
      deleteBtn.dataset.id = tx.id;
      deleteBtn.textContent = 'Delete';
      deleteBtn.setAttribute('aria-label', 'Delete transaction: ' + tx.name);

      li.appendChild(nameSpan);
      li.appendChild(amountSpan);
      li.appendChild(categorySpan);
      li.appendChild(dateSpan);
      li.appendChild(deleteBtn);

      list.appendChild(li);
    });
  };

  /**
   * Rebuild all <option> elements in the category <select> from Store.categories.
   * Preserves the currently selected value if it still exists in the new list;
   * otherwise resets to the first option.
   * Requirements: 7.2, 5.4
   */
  Renderer.renderCategoryOptions = function () {
    var select = document.getElementById('category');
    if (!select) return;

    var currentValue = select.value;

    // Clear and rebuild options
    select.innerHTML = '';
    Store.categories.forEach(function (cat) {
      var option = document.createElement('option');
      option.value = cat;
      option.textContent = cat;
      select.appendChild(option);
    });

    // Preserve selection if still valid, otherwise default to first option
    if (currentValue && Store.categories.indexOf(currentValue) !== -1) {
      select.value = currentValue;
    } else {
      select.selectedIndex = 0;
    }
  };

  /** Stub: update / create the Chart.js pie chart. */
  Renderer.renderChart = function () {};

  /**
   * Rebuild the monthly summary DOM inside #monthly-summary.
   * - Computes groupByMonth(Store.transactions) to get a map of YYYY-MM keys.
   * - Sorts keys descending (most recent month first).
   * - If empty, renders a no-data message.
   * - Otherwise renders one row per month with label and formatted total.
   * - Wraps in try/catch and calls Renderer.showError on failure.
   *
   * Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6
   */
  Renderer.renderMonthlySummary = function () {
    var container = document.getElementById('monthly-summary');
    if (!container) return;

    try {
      var grouped = groupByMonth(Store.transactions);
      var keys = Object.keys(grouped).sort(function (a, b) {
        return b.localeCompare(a);
      });

      container.innerHTML = '';

      if (keys.length === 0) {
        var empty = document.createElement('p');
        empty.className = 'monthly-empty';
        empty.textContent = 'No spending data yet.';
        container.appendChild(empty);
        return;
      }

      keys.forEach(function (key) {
        var entry = grouped[key];

        var row = document.createElement('div');
        row.className = 'monthly-row';

        var labelSpan = document.createElement('span');
        labelSpan.className = 'monthly-label';
        labelSpan.textContent = entry.label;

        var totalSpan = document.createElement('span');
        totalSpan.className = 'monthly-total';
        totalSpan.textContent = '$' + Formatter.toMoney(entry.total);

        row.appendChild(labelSpan);
        row.appendChild(totalSpan);
        container.appendChild(row);
      });
    } catch (err) {
      Renderer.showError(null, 'Could not render monthly summary: ' + err.message);
    }
  };

  /** Stub: master re-render — calls all render functions above. */
  Renderer.renderAll = function () {};

  /**
   * Apply the given theme to <body> by toggling CSS classes and updating
   * the #theme-toggle aria-label.
   * - Removes both 'light-mode' and 'dark-mode' from document.body.classList.
   * - Adds the class matching `theme` ('light-mode' or 'dark-mode').
   * - Sets #theme-toggle aria-label to 'Switch to dark mode' for light theme,
   *   or 'Switch to light mode' for dark theme.
   *
   * Requirements: 9.1, 9.2
   *
   * @param {'light'|'dark'} theme
   */
  Renderer.applyTheme = function (theme) {
    document.body.classList.remove('light-mode', 'dark-mode');
    document.body.classList.add(theme + '-mode');

    var toggleBtn = document.getElementById('theme-toggle');
    if (toggleBtn) {
      toggleBtn.setAttribute(
        'aria-label',
        theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
      );
    }
  };

  /**
   * Inject an inline error message directly below `field`.
   * If `field` is null, appends the error to <body> as a fallback.
   *
   * @param {HTMLElement|null} field - The form field element (or null for global).
   * @param {string} msg - The error message text.
   */
  Renderer.showError = function (field, msg) {
    const span = document.createElement('span');
    span.className = 'field-error';
    span.textContent = msg;
    if (field && field.parentNode) {
      field.parentNode.insertBefore(span, field.nextSibling);
    } else {
      // Fallback: prepend to <main> or <body> when no specific field is given
      const container = document.querySelector('main') || document.body;
      container.insertBefore(span, container.firstChild);
    }
  };

  /** Remove all inline error elements from the page. */
  Renderer.clearErrors = function () {
    document.querySelectorAll('.field-error').forEach(function (el) {
      el.parentNode.removeChild(el);
    });
  };


  // ─────────────────────────────────────────────────────────────────────────
  // App.ChartManager — Chart.js instance lifecycle (stub — implemented in task 5.1)
  // ─────────────────────────────────────────────────────────────────────────
  const ChartManager = {};

  /** Holds the single Chart.js instance (prevents duplicate canvas contexts). */
  ChartManager.chart = null;

  /**
   * Static 13-color palette — all unique hex values, one per category slot.
   * Requirements: 6.4
   */
  ChartManager.PALETTE = [
    '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF',
    '#FF9F40', '#E7E9ED', '#71B37C', '#EA526F', '#23B5D3',
    '#279AF1', '#F18F01', '#C73E1D'
  ];

  /**
   * Build the data structure needed by Chart.js from the current transactions
   * and categories list.
   *
   * Algorithm:
   *   1. Return an empty structure immediately when transactions is empty.
   *   2. Compute the total of all transaction amounts.
   *   3. For each category that has at least one transaction, compute:
   *        percentage = (categorySum / totalSum) * 100
   *   4. Assign colors from the static palette by category index.
   *
   * @param {Array}  transactions - Array of Transaction objects.
   * @param {string[]} categories - Ordered list of category names.
   * @returns {{ labels: string[], data: number[], backgroundColor: string[] }}
   *
   * Requirements: 6.1, 6.2, 6.3, 6.4
   */
  ChartManager.buildChartData = function (transactions, categories) {
    if (!transactions || transactions.length === 0) {
      return { labels: [], data: [], backgroundColor: [] };
    }

    // Sum amounts per category
    var sums = {};
    var totalSum = 0;
    transactions.forEach(function (tx) {
      sums[tx.category] = (sums[tx.category] || 0) + tx.amount;
      totalSum += tx.amount;
    });

    var labels = [];
    var data = [];
    var backgroundColor = [];
    var paletteIndex = 0;

    // Iterate over categories in order, only include those with at least one tx
    categories.forEach(function (cat) {
      if (sums[cat] !== undefined) {
        labels.push(cat);
        data.push((sums[cat] / totalSum) * 100);
        backgroundColor.push(ChartManager.PALETTE[paletteIndex % ChartManager.PALETTE.length]);
        paletteIndex++;
      }
    });

    return { labels: labels, data: data, backgroundColor: backgroundColor };
  };

  /**
   * Show/hide the chart canvas and create or update the Chart.js pie chart.
   *
   * Behavior:
   *   - If Chart.js is not loaded (`typeof Chart === 'undefined'`), render a
   *     text fallback message and return.
   *   - If `transactions` is empty, hide the canvas and show #chart-placeholder.
   *   - Otherwise show the canvas, hide the placeholder, build chart data, then:
   *       • Create a new Chart instance if none exists.
   *       • Update the existing instance (avoiding duplicate canvas contexts)
   *         if one already exists.
   *
   * @param {Array}  transactions - Array of Transaction objects.
   * @param {string[]} categories - Ordered list of category names.
   *
   * Requirements: 6.1, 6.2, 6.3, 6.4, 6.5
   */
  ChartManager.update = function (transactions, categories) {
    var canvas      = document.getElementById('spending-chart');
    var placeholder = document.getElementById('chart-placeholder');

    // Guard: Chart.js CDN failed to load
    if (typeof Chart === 'undefined') {
      if (canvas)      { canvas.hidden = true; }
      if (placeholder) {
        placeholder.hidden = false;
        placeholder.textContent = 'Chart unavailable — could not load Chart.js.';
      }
      return;
    }

    // Guard: no transactions → hide chart, show placeholder
    if (!transactions || transactions.length === 0) {
      if (canvas)      { canvas.hidden = true; }
      if (placeholder) { placeholder.hidden = false; }
      // Destroy any existing chart so a fresh one is created next time
      if (ChartManager.chart) {
        ChartManager.chart.destroy();
        ChartManager.chart = null;
      }
      return;
    }

    // There are transactions → show canvas, hide placeholder
    if (canvas)      { canvas.hidden = false; }
    if (placeholder) { placeholder.hidden = true; }

    var chartData = ChartManager.buildChartData(transactions, categories);

    if (!ChartManager.chart) {
      // Create a brand-new Chart instance
      ChartManager.chart = new Chart(canvas.getContext('2d'), {
        type: 'pie',
        data: {
          labels: chartData.labels,
          datasets: [{
            data: chartData.data,
            backgroundColor: chartData.backgroundColor
          }]
        },
        options: {
          plugins: {
            legend: {
              display: true
            },
            tooltip: {
              callbacks: {
                label: function (context) {
                  var label = context.label || '';
                  var value = context.parsed !== undefined ? context.parsed : 0;
                  return label + ': ' + value.toFixed(1) + '%';
                }
              }
            }
          }
        }
      });
    } else {
      // Update the existing instance to avoid duplicate canvas contexts
      ChartManager.chart.data.labels                    = chartData.labels;
      ChartManager.chart.data.datasets[0].data          = chartData.data;
      ChartManager.chart.data.datasets[0].backgroundColor = chartData.backgroundColor;
      ChartManager.chart.update();
    }
  };


  // ─────────────────────────────────────────────────────────────────────────
  // App.EventHandlers — all addEventListener wiring (stub — implemented in task 8.2)
  // ─────────────────────────────────────────────────────────────────────────
  const EventHandlers = {};

  /** Stub: bind all event listeners. */
  EventHandlers.bindAll = function () {};


  // ─────────────────────────────────────────────────────────────────────────
  // App.init() — bootstrap function (stub — implemented in task 8.3)
  // ─────────────────────────────────────────────────────────────────────────
  /**
   * Stub: bootstrap the application.
   * Will call Store.loadAll(), Renderer.applyTheme(), Renderer.renderAll(),
   * and EventHandlers.bindAll() once all sub-modules are implemented.
   */
  function init() {}

  // ─────────────────────────────────────────────────────────────────────────
  // Public API — expose sub-modules on the App namespace
  // ─────────────────────────────────────────────────────────────────────────
  const App = {};

  App.Store         = Store;
  App.Validator     = Validator;
  App.Formatter     = Formatter;
  App.Renderer      = Renderer;
  App.ChartManager  = ChartManager;
  App.EventHandlers = EventHandlers;
  App.init          = init;

  return App;

})();
