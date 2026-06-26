# Requirements Document

## Introduction

The Expense & Budget Visualizer is a client-side web application for tracking personal expenses and visualizing spending by category. It runs entirely in the browser with no backend server, using Vanilla JavaScript, HTML, and CSS only. All data is persisted in the browser's LocalStorage. The application provides an input form for logging transactions, a scrollable transaction list, an auto-updating total balance, a pie chart of spending by category, and three optional interactive features: custom categories, a monthly summary view, and a dark/light mode toggle.

The application is delivered as exactly three files: one HTML file, one CSS file inside a `css/` folder, and one JavaScript file inside a `js/` folder.

## Glossary

- **App**: The Expense & Budget Visualizer client-side web application.
- **Transaction**: A single expense record consisting of an item name, a monetary amount, a category, and the date it was recorded.
- **Category**: A label grouping transactions (e.g., Food, Transport, Fun, or a user-defined label).
- **Transaction_List**: The scrollable UI component that displays all saved transactions.
- **Balance_Display**: The UI component that shows the running total of all transaction amounts.
- **Pie_Chart**: The visual chart component that renders spending distribution by category.
- **Form**: The input form component used to create a new transaction.
- **LocalStorage**: The browser's Web Storage API used for client-side data persistence.
- **Monthly_Summary**: A view that aggregates and displays transaction totals grouped by calendar month.
- **Theme**: The visual color scheme of the App — either light or dark.

---

## Requirements

### Requirement 1: Technology Stack and File Structure

**User Story:** As a developer, I want the application to be built with plain HTML, CSS, and Vanilla JavaScript so that it runs in any modern browser without a build step or server.

#### Acceptance Criteria

1. THE App SHALL be implemented using only HTML, CSS, and Vanilla JavaScript with no frameworks (React, Vue, Angular, etc.), no TypeScript, and no build tools.
2. THE App SHALL consist of exactly one HTML file at the project root, exactly one CSS file located inside a `css/` folder, and exactly one JavaScript file located inside a `js/` folder.
3. THE App SHALL require no backend server and SHALL be launchable by opening the HTML file directly in a browser.
4. WHERE a charting library is used, THE App SHALL load it via a CDN `<script>` tag with no npm or package manager installation required.
5. THE App SHALL function correctly — producing no JavaScript errors, rendering the complete UI, and making all features operable — in the latest stable version of Chrome, Firefox, Edge, and Safari available at the time of testing.

---

### Requirement 2: Data Persistence

**User Story:** As a user, I want my transactions to be saved automatically so that my data is still available when I reopen the browser.

#### Acceptance Criteria

1. WHEN a transaction is added, THE App SHALL persist the updated transaction list to LocalStorage; IF the write operation fails, THEN THE App SHALL display an inline error message informing the user that the data could not be saved.
2. WHEN a transaction is deleted, THE App SHALL persist the updated transaction list to LocalStorage; IF the write operation fails, THEN THE App SHALL display an inline error message informing the user that the data could not be saved.
3. WHEN the App is loaded, THE App SHALL read all previously saved transactions from LocalStorage and render them in the Transaction_List in the order they were originally added.
4. IF a LocalStorage read operation fails on load, THEN THE App SHALL display an inline error message informing the user that previously saved data could not be loaded.

---

### Requirement 3: Transaction Input Form

**User Story:** As a user, I want a form to enter expense details so that I can log each spending item quickly.

#### Acceptance Criteria

1. THE Form SHALL contain an Item Name text field (maximum 100 characters), an Amount number field (maximum value 999,999,999.99 with up to 2 decimal places), and a Category selector.
2. THE Form SHALL include at least the default categories Food, Transport, and Fun in the Category selector.
3. WHEN the Form is submitted with the Item Name field filled, the Amount field containing a positive number not exceeding 999,999,999.99, and a Category selected, THE App SHALL add a new Transaction to the Transaction_List.
4. IF the Form is submitted with the Item Name field empty or the Amount field empty, THEN THE App SHALL display a validation error message directly below each empty field and SHALL NOT add a transaction.
5. IF the Form is submitted with an Amount value that is zero, negative, non-numeric, or greater than 999,999,999.99, THEN THE App SHALL display a validation error message directly below the Amount field and SHALL NOT add a transaction.
6. WHEN a transaction is successfully added, THE Form SHALL reset the Item Name field to empty, the Amount field to empty, and the Category selector to the first default category option.

---

### Requirement 4: Transaction List

**User Story:** As a user, I want to see all my logged expenses in a list so that I can review and manage my spending history.

#### Acceptance Criteria

1. THE Transaction_List SHALL display every saved transaction showing its item name, amount formatted to 2 decimal places, category, and the date the transaction was recorded.
2. THE Transaction_List SHALL be scrollable when the number of transactions exceeds the visible area.
3. WHEN a user activates the delete button on a transaction row, THE App SHALL remove that transaction from the Transaction_List and from LocalStorage.
4. IF the Transaction_List contains no transactions, THEN THE App SHALL display a placeholder message within the Transaction_List area indicating that no transactions have been added yet.
5. THE Transaction_List SHALL display transactions in reverse chronological order (most recently added transaction first).

---

### Requirement 5: Total Balance Display

**User Story:** As a user, I want to see my total spending at a glance so that I always know how much I have spent overall.

#### Acceptance Criteria

1. THE Balance_Display SHALL show the sum of the amounts of all transactions currently in the Transaction_List, formatted to 2 decimal places; IF the Transaction_List is empty, THE Balance_Display SHALL show 0.00.
2. WHEN a transaction is added, THE Balance_Display SHALL update to reflect the new total without requiring a page reload.
3. WHEN a transaction is deleted, THE Balance_Display SHALL update to reflect the new total without requiring a page reload.
4. THE Balance_Display SHALL be fixed to the top of the viewport so that it remains visible when the user scrolls down the page.

---

### Requirement 6: Spending Pie Chart

**User Story:** As a user, I want a visual chart of my spending by category so that I can easily understand where my money is going.

#### Acceptance Criteria

1. WHEN the Transaction_List contains at least one transaction, THE Pie_Chart SHALL render a pie chart where each slice represents one category and its size is proportional to that category's share of total spending, with the percentage contribution displayed for each slice.
2. WHEN a transaction is added, THE Pie_Chart SHALL update automatically to reflect the new spending distribution.
3. WHEN a transaction is deleted, THE Pie_Chart SHALL update automatically to reflect the new spending distribution.
4. THE Pie_Chart SHALL assign a distinct color to each category and SHALL include a legend that identifies each category by name and its assigned color.
5. WHEN the Transaction_List is empty, THE Pie_Chart SHALL hide the chart canvas and display a text placeholder message indicating that no spending data is available.

---

### Requirement 7: Custom Categories

**User Story:** As a user, I want to add my own spending categories so that I can track expenses that do not fit the default options.

#### Acceptance Criteria

1. THE App SHALL provide a UI control that allows the user to define and save a new category name of 1 to 50 characters.
2. WHEN a custom category is saved, THE App SHALL add it to the Category selector in the Form.
3. WHEN a custom category is saved, THE App SHALL persist it to LocalStorage so that it remains available after the page is reloaded.
4. IF a user attempts to save a category with an empty name or a name consisting only of whitespace characters, THEN THE App SHALL display a validation error and SHALL NOT add the category.
5. IF a user attempts to save a category name that already exists among both default and custom categories (case-insensitive comparison), THEN THE App SHALL display an error message and SHALL NOT add a duplicate category.
6. IF the user has already saved 10 custom categories, THEN THE App SHALL display an informational message indicating the maximum number of custom categories has been reached and SHALL NOT allow adding another.
7. WHEN a custom category is successfully saved, THE App SHALL display a confirmation message indicating the category was added.

---

### Requirement 8: Monthly Summary View

**User Story:** As a user, I want to see a summary of my spending grouped by month so that I can track how my expenses change over time.

#### Acceptance Criteria

1. THE App SHALL provide a Monthly_Summary view that groups transactions by calendar month and year (e.g., "June 2025").
2. WHEN the Monthly_Summary view is activated, THE App SHALL display, for each calendar month that contains at least one transaction, the total amount spent in that month calculated as the sum of all transaction amounts whose recorded date falls within that calendar month.
3. THE Monthly_Summary view SHALL display months in reverse chronological order (most recent first).
4. WHEN a transaction is added or deleted while the Monthly_Summary view is displayed to the user, THE App SHALL reflect the updated monthly totals immediately without requiring a page reload.
5. WHEN no transactions exist in the system, THE App SHALL display a message within the Monthly_Summary view indicating there is no spending data to summarize.
6. IF a data retrieval error occurs when loading or updating the Monthly_Summary view, THEN THE App SHALL display an inline error message within the view indicating that the summary could not be loaded.

---

### Requirement 9: Dark/Light Mode Toggle

**User Story:** As a user, I want to switch between dark and light visual themes so that I can use the application comfortably in different lighting conditions.

#### Acceptance Criteria

1. THE App SHALL provide a toggle control that switches the Theme between light mode and dark mode and SHALL visually indicate the currently active Theme on the toggle control itself.
2. WHEN the toggle is activated, THE App SHALL apply the selected Theme to all visible UI components within 300 milliseconds and without requiring a page reload.
3. WHEN a Theme is selected, THE App SHALL persist the user's Theme preference to LocalStorage.
4. WHEN the App is loaded and a Theme preference has been previously saved to LocalStorage, THE App SHALL apply that saved Theme preference before rendering any UI content.
5. IF no Theme preference has been previously saved, THEN THE App SHALL default to light mode.

---

### Requirement 10: Performance and Usability

**User Story:** As a user, I want the application to feel fast and easy to use so that managing my expenses is not frustrating.

#### Acceptance Criteria

1. THE App SHALL render the initial page and all saved transactions within 2 seconds on a standard desktop connection.
2. WHEN a transaction is added or deleted, THE App SHALL update the Transaction_List, Balance_Display, and Pie_Chart within 300 milliseconds.
3. THE App SHALL use a readable font size of at least 14px for all body text and form labels.
4. THE App SHALL provide sufficient color contrast between text and background to meet WCAG 2.1 AA contrast ratio requirements (minimum 4.5:1 for normal text).
5. THE App SHALL be usable on viewport widths from 320px to 1920px without horizontal scrolling or content overflow.
