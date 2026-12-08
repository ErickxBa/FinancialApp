# FinancialApp — Personal Finance, Zero-Based Budgeting & Wealth Growth PWA

**FinancialApp** is a mobile-first, installable Progressive Web App (PWA) designed for zero-based budgeting, multi-account cash flow control, personal loan tracking, recurring obligation management, and long-term wealth building.

> **Language Design:** All source code, identifiers, SQL migrations, API contracts, tests, and repository documentation are written strictly in **English**. All user-facing UI labels, alerts, forms, and notifications are localized in **Spanish**.

---

## Core Financial Rules & Features

1. **Zero-Based Monthly Allocation (`$675.00` Reference Model):**
   - **Committed Fixed Outflows (`$85.00`):** Basic Utilities (`$60.00`), Digital Subscriptions (`$15.00` — Google, Spotify, Netflix), and Frozen Family Savings (`$10.00` at `0%` yield, excluded from operable cash).
   - **Flexible High-Yield Savings (`$100.00/month`):** Instant-access reserve liquidity (`FLEXIBLE_SAVINGS`), separated from daily spending.
   - **Capital Investments (`$100.00/month`):** Project capital (`PROJECT_INVESTMENT` with ROI %) and refundable credit-building collateral (`CREDIT_COLLATERAL`).
   - **Bank Loans Payable (`BANK_LOANS_PAYABLE`):** French (fixed installment) and German (constant principal + decreasing interest) amortization, DTI capacity (`<= 25%` safe, `25%-30%` warning, `> 30%` danger), and automatic deduction of active monthly installments from operable liquidity (`$390 - activeMonthlyBankInstallments`).
   - **True Net Worth Equation:** `(liquidAccounts + flexibleSavings + frozenFamilySavings + projectInvestments + creditCollateral + personalLoansReceivable) - remainingBankDebtPrincipal`.
   - **Operable Monthly Liquidity (`$390.00`):** Essentials (`$265.00`) + Lifestyle & Leisure (`$125.00`).
2. **Dynamic Daily Burn Rate Engine:**
   - Computes real-time `dailySafeLimit = remainingOperableBalance / remainingDaysInMonth` and `paceRatio` (% budget spent vs. % month elapsed) with health badges (`UNDER_PACE`, `ON_PACE`, `FAST_BURN`, `OVER_BUDGET`).
3. **Multi-Account Mapping & `$0.41` Interbank Fee Rule:**
   - Supports `CHECKING`, `CASH`, `DIGITAL_WALLET` (e.g., Deuna!), `FROZEN_SAVINGS`, and `INVESTMENT_VAULT`.
   - Atomic `execute_account_transfer` RPC applies a `$0.41` interbank fee (or configured institution fee) **only** when transferring between two `CHECKING` accounts at different institutions; internal transfers, cash, and digital wallets transfer at `$0.00`.
   - Atomic `reconcile_account_balance` RPC ("Cuadrar saldo real") calculates `delta = real_balance - current_balance`, updates the account, and records an `ADJUSTMENT` ledger entry.
4. **Sub-5-Second Expense Entry, Quick Shortcuts, OCR & Undo:**
   - Customizable 1-click Quick Shortcuts (pre-seeded with *Metro de Quito* `$0.45`, *Café* `$1.50`, *Almuerzo* `$3.50`) with a **5-second Undo toast** (`undo_expense_transaction` RPC).
   - **100% Client-Side Receipt OCR Scanner** powered by `tesseract.js` + deterministic `parseReceiptText` engine that pre-fills amount and merchant before user confirmation.
   - Fixed payment reminders with monthly date advancement (`pay_recurring_reminder` RPC) preserving `due_day` across month lengths.
5. **Investments, Compound Simulator & Personal Loans:**
   - Custom investment portfolio CRUD (`FIXED_TERM`, `HIGH_YIELD_SAVINGS`, `INDEX_ETF`, `EMERGENCY_LIQUID`, `CUSTOM`) plus interactive 1, 3, and 5-year compound interest projections.
   - Personal loans from savings (`create_personal_loan`, `record_loan_repayment`) tracked separately under **"Dinero Prestado por Cobrar"** with `ACTIVE -> PARTIAL -> PAID` transitions and overpayment prevention.
6. **Privacy, Security & Accounting Exports:**
   - **4-Digit Quick PIN Gate** using salted Web Crypto `PBKDF2-SHA256` verification alongside Supabase SSR authentication.
   - **Smart Privacy Mode ("Ojito"):** Masks all currency figures as `$••••` and auto-locks after **45 seconds** of inactivity or immediately on `document.visibilitychange` (`hidden`).
   - **Browser-Side Accounting Reports:** Exports multi-sheet `.xlsx` workbooks (`Movimientos`, `Cuentas`, `Inversiones`, `Préstamos`) via `xlsx` and formatted `.pdf` monthly statements via `jspdf` + `jspdf-autotable`.

---

## Architecture Overview

FinancialApp enforces a strict layered boundary between **Frontend (`@frontend/*`)**, **Backend (`@backend/*`)**, and **Shared (`@shared/*`)** code, anchored by a thin Next.js App Router delivery layer (`src/app/`):

- **Frontend components and hooks NEVER import Supabase database query builders or server clients directly.** All data mutations and queries flow over JSON REST endpoints under `/api/*` (with an automatic `localStorage` preview fallback when Supabase environment variables are not configured).
- **CSS & Design Tokens** are centralized in `src/frontend/styles/globals.css` supporting dual themes (**Crisp Daylight** and **OLED Slate**), semantic component classes (`.app-card`, `.btn-*`, `.input-field`, `.badge-*`, `.modal-*`), and strict `tabular-nums` alignment on currency readouts.

```mermaid
flowchart LR
  UI["@frontend/features & providers (React 19 Client UI)"] --> APIClient["@frontend/lib/api-client.ts (Fetch JSON)"]
  APIClient --> Routes["src/app/api/* (Next.js App Router Handlers)"]
  Routes --> Controllers["@backend/controllers/* (Zod Parse & HTTP Mapping)"]
  Controllers --> Services["@backend/services/* (Use-Case Orchestration)"]
  Services --> Domain["@backend/domain/* (Pure Financial Engines)"]
  Services --> Repos["@backend/repositories/* (Supabase SSR & Atomic RPCs)"]
  Repos --> DB[("PostgreSQL + RLS + SECURITY DEFINER RPCs")]
  UI -. reads pure calculations .-> Domain
  Domain --> Shared["@shared/* (Constants, Entity Types, Currency Math)"]
  UI --> Shared
```

---

## Directory Structure

```text
FinancialApp/
├── public/
│   ├── icons/                       # PWA SVG app icons (192x192, 512x512)
│   └── sw.js                        # Service worker for offline shell caching
├── supabase/migrations/
│   ├── 0001_initial_schema.sql      # Tables, RLS policies, handle_new_user() trigger
│   ├── 0002_accounts_rpcs.sql       # execute_account_transfer, reconcile_account_balance
│   ├── 0003_budget_transactions_rpcs.sql # log_quick_expense, undo_expense_transaction
│   ├── 0004_loans_rpcs.sql          # create_personal_loan, record_loan_repayment
│   └── 0005_reminders_rpcs.sql      # next_due_date migration, pay_recurring_reminder
├── src/
│   ├── middleware.ts                # Supabase SSR session refresh (passes /api/* through)
│   ├── app/                         # Thin Next.js App Router pages, layout & API routes
│   │   ├── layout.tsx               # Root layout mounting Theme, Privacy & globals.css
│   │   ├── manifest.ts              # Web App Manifest
│   │   ├── page.tsx                 # Dashboard route (BudgetDashboard)
│   │   ├── login/page.tsx           # Authentication route
│   │   ├── accounts/page.tsx        # Accounts & transfers route
│   │   ├── investments/page.tsx     # Frozen vault, portfolio & simulator route
│   │   ├── loans/page.tsx           # Personal loans receivable route
│   │   ├── reports/page.tsx         # Monthly Excel & PDF exports route
│   │   └── api/                     # 18 thin REST route handlers -> @backend/controllers
│   ├── shared/                      # Framework-agnostic contracts & pure utilities
│   │   ├── constants/finance.constants.ts
│   │   ├── types/                   # account, auth, budget, investment, loan, transaction, report
│   │   └── utils/                   # cn.ts, currency.ts, math.ts
│   ├── backend/                     # Server-side logic, schemas, domain & DB access
│   │   ├── config/env.ts            # Zod-validated Supabase env helper
│   │   ├── domain/                  # Pure financial rules & engines (unit-tested)
│   │   ├── schemas/                 # Centralized Zod validation schemas
│   │   ├── repositories/            # Supabase SSR server client, middleware & RPC adapters
│   │   ├── services/                # Application service orchestrators
│   │   └── controllers/             # HTTP request parsers & standardized JSON responses
│   └── frontend/                    # Client UI, state providers, hooks & centralized styles
│       ├── styles/globals.css       # Semantic CSS tokens, scrollbars & component primitives
│       ├── lib/                     # api-client, pin-crypto, ocr, excel/pdf exporters, preview defaults
│       ├── providers/               # ThemeProvider, PrivacyProvider, QuickExpenseProvider
│       ├── hooks/                   # Feature state hooks consuming /api/*
│       ├── components/              # ui/ primitives, layout/ shell, pwa/ registrar
│       └── features/                # auth, accounts, budget, investments, loans, transactions, reports
└── tests/
    ├── backend/domain/              # Unit tests for pure backend financial engines
    └── frontend/                    # Unit tests for PIN crypto, undo & privacy auto-lock
```

---

## REST API Surface (`src/app/api/*`)

| Method | Endpoint | Controller | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | `healthController.getHealth` | Supabase & runtime keep-alive health check |
| `GET`, `POST` | `/api/accounts` | `accountController.listWorkspace` / `create` | List accounts + transfer history, create account |
| `PATCH`, `DELETE` | `/api/accounts/[id]` | `accountController.update` / `remove` | Update or archive an account |
| `POST` | `/api/accounts/transfer` | `accountController.transfer` | Execute atomic transfer (`$0.41` interbank rule) |
| `POST` | `/api/accounts/reconcile` | `accountController.reconcile` | Execute Checkpoint Balance Reconciliation |
| `GET` | `/api/budget` | `budgetController.getDashboard` | Budget summary, burn rate, shortcuts, loans receivable |
| `GET`, `POST` | `/api/budget/reminders` | `reminderController.list` / `create` | List (auto-seeding defaults) or create reminder |
| `PATCH`, `DELETE` | `/api/budget/reminders/[id]` | `reminderController.update` / `remove` | Edit or delete recurring reminder |
| `POST` | `/api/budget/reminders/[id]/pay` | `reminderController.pay` | Mark reminder paid & advance `next_due_date` 1 month |
| `POST` | `/api/transactions` | `transactionController.logExpense` | Log fast/OCR expense atomically |
| `DELETE` | `/api/transactions/[id]` | `transactionController.undoExpense` | Revert expense & restore account balance |
| `GET`, `POST` | `/api/transactions/shortcuts` | `transactionController.listShortcuts` / `createShortcut` | Manage customizable 1-click shortcuts |
| `DELETE` | `/api/transactions/shortcuts/[id]` | `transactionController.deleteShortcut` | Remove a custom shortcut |
| `GET`, `POST` | `/api/investments` | `investmentController.listPortfolio` / `create` | List portfolio + buckets, add investment vehicle |
| `PATCH`, `DELETE` | `/api/investments/[id]` | `investmentController.update` / `remove` | Update or delete investment vehicle |
| `GET`, `POST` | `/api/loans` | `loanController.listLoans` / `create` | List receivable loans, disburse new personal loan |
| `POST` | `/api/loans/[id]/repay` | `loanController.repay` | Record partial or full loan repayment |
| `GET` | `/api/reports` | `reportController.getMonthlyReport` | Aggregate monthly dataset for Excel/PDF exports |

---

## Zero-Cost Tech Stack

- **Framework:** Next.js `15.5.29` (App Router, TypeScript `5.8.3` with `"strict": true`) + React `19.1.0`
- **Styling:** Tailwind CSS `3.4.17` + centralized CSS custom properties (`src/frontend/styles/globals.css`) + `lucide-react`
- **Backend & Database:** Supabase Free Tier (PostgreSQL + Row Level Security + SSR Auth via `@supabase/ssr`)
- **Validation:** `zod` across environment config, API payloads, DB rows, and UI forms
- **Browser-Side Processing:** `tesseract.js` (OCR), `xlsx` (Excel workbooks), `jspdf` + `jspdf-autotable` (PDF statements), Web Crypto `PBKDF2-SHA256` (Quick PIN)
- **Testing & CI/CD:** Jest `29.7` (`next/jest`), React Testing Library, ESLint, GitHub Actions (`.github/workflows/ci.yml` + `keep-alive.yml` 5-day health ping)

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` (or `.env`) and populate your Supabase project credentials:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```
   > If credentials are left empty or placeholder values are used, FinancialApp runs in **local preview mode** (`localStorage`) so you can explore the full UI and builds/CI succeed without live secrets.

3. **Apply Supabase SQL migrations:**
   Run the SQL files in `supabase/migrations/` sequentially (`0001_initial_schema.sql` through `0005_reminders_rpcs.sql`) in your Supabase SQL Editor or via the Supabase CLI.

4. **Start the development server:**
   ```bash
   npm run dev
   ```

---

## Verification, Testing & CI/CD

Run the full quality gate locally before pushing changes:

```bash
# 1. Strict TypeScript compilation
npx tsc --noEmit

# 2. Unit & integration test suite (10 suites, 45 tests)
npm test

# 3. ESLint check
npm run lint

# 4. Optimized production build
npm run build
```

GitHub Actions automatically runs `.github/workflows/ci.yml` (`lint`, `tsc --noEmit`, `npm test -- --ci`, `npm run build`) on pushes/PRs, and `.github/workflows/keep-alive.yml` keeps the Supabase free-tier database active every 5 days via `/api/health`.
