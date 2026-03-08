# Personal Finance PWA

## Current State
New project. No existing code.

## Requested Changes (Diff)

### Add
- Full PWA setup: `manifest.json`, service worker with offline caching, `<meta>` viewport and theme-color tags, apple-touch-icon references
- IndexedDB layer (`db.ts`) with stores: `accounts`, `transactions`, `investments`, `netWorthSnapshots`, `timeline`, `settings`, `categories`; indexes on date, account, category, type
- Bottom navigation bar (7 tabs): Dashboard, Transactions, Accounts, Investments, Reports, Insights, Settings
- **Dashboard**: Net Worth, Monthly Income, Monthly Expenses, Savings, Savings Rate summary cards; Recharts pie (expense breakdown), bar (monthly spending trend), line (net worth growth); Quick Expense widget (Amount + Category + Account, 3-tap save)
- **Accounts module**: CRUD for accounts (name, type: bank/cash, opening balance); default seed data (HDFC Bank, ICICI Bank, Axis Bank, Cash); balance auto-updates on transaction create/edit/delete; account reconciliation flow (enter actual balance, show variance, create adjustment entry)
- **Transaction engine**: types Income, Expense, Investment Purchase, Investment Withdrawal, Reconciliation Adjustment; balance logic applied on write; detailed fields (amount, category, subcategory, account, date, notes)
- **Income tracking**: customizable categories (Salary, Wife Salary, Interest, Dividends, Other defaults); account balance auto-increments
- **Expense tracking**: customizable categories (Groceries, Fuel, Shopping, Utilities, Dining defaults); simple vs detailed entry mode
- **Investment tracking**: types Stocks, Mutual Funds, Fixed Deposits, Crypto, Other; fields (name, type, amount invested, account used, current value); profit/loss calculation; price update flow that does NOT affect account balances
- **Transaction history**: searchable + filterable (date range, account, category, subcategory, type, amount range, notes keyword); lazy/paginated loading
- **Smart Insights tab**: auto-generated observations (category spend delta vs last month, top categories, savings rate change, net worth change); calculated on demand
- **Financial timeline**: milestone records in IndexedDB (first investment, net worth thresholds, highest savings month, largest expense); chronological display
- **Reports tab**: PDF export (jsPDF) and CSV export (PapaParse) covering income summary, expense breakdown, top transactions, net worth summary
- **Reminder system**: Notifications API permission request; daily reminder toggle + time picker stored in settings; scheduled via `setTimeout`/`setInterval` relative to current time
- **Settings page**: light/dark theme toggle (persisted in IndexedDB settings), transaction entry mode toggle (simple/detailed), category management (add/edit/delete income & expense), account management shortcut, backup export (finance-backup.json), backup restore (import JSON), daily reminder toggle + time picker
- **Backup system**: serialize all IndexedDB stores to JSON and trigger download; restore by parsing uploaded JSON and bulk-inserting to stores

### Modify
- Nothing (new project)

### Remove
- Nothing (new project)

## Implementation Plan
1. Create IndexedDB service (`src/lib/db.ts`) with all stores, indexes, and CRUD helpers
2. Create React context/hooks for data access (`useAccounts`, `useTransactions`, `useInvestments`, etc.)
3. Build PWA manifest and service worker registration
4. Implement bottom navigation shell with 7 tabs
5. Build Dashboard page (summary cards + Recharts + quick expense widget)
6. Build Accounts page + reconciliation flow
7. Build Transactions page (list, filters, lazy load, add/edit modal)
8. Build Investments page (list, add/edit, price update)
9. Build Reports page (PDF + CSV export)
10. Build Insights page (on-demand calculations)
11. Build Settings page (all toggles, category management, backup/restore, reminder)
12. Add Financial Timeline component
13. Apply mobile-first Tailwind styling: safe area insets, card shadows, smooth transitions, color palette
14. Wire notification/reminder system
