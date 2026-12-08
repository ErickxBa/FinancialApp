"use client";

import { createSupabaseBrowserClient } from "@/shared/lib/supabase/client";
import { fetchAccounts } from "@/features/accounts/services/accountService";
import type { Account } from "@/features/accounts/types";
import {
  buildDefaultPreviewCategories,
  fetchCategories,
  fetchProfileTargets,
} from "@/features/budget/services/budgetService";
import {
  computeDailyBurnRate,
  computeZeroBasedSummary,
} from "@/features/budget/utils/burnRateMath";
import { fetchInvestments } from "@/features/investments/services/investmentService";
import type { InvestmentInstrument } from "@/features/investments/types";
import { fetchLoans } from "@/features/loans/services/loanService";
import type { PersonalLoan } from "@/features/loans/types";
import {
  transactionRowSchema,
  type ExpenseTransaction,
} from "@/features/transactions/types";
import {
  PREVIEW_ACCOUNTS_KEY,
  PREVIEW_TRANSACTIONS_KEY,
} from "@/features/transactions/hooks/useQuickExpenseContext";
import { roundCurrency } from "@/shared/utils/math";
import {
  filterTransactionsByMonth,
  formatMonthLabel,
  getMonthReferenceDate,
} from "@/features/reports/utils/reportAggregator";
import type { MonthlyReportDataset } from "@/features/reports/types";
import { DEFAULT_BUDGET_NUMBERS } from "@/features/budget/types";

const PREVIEW_INVESTMENTS_KEY = "financialapp_preview_investments_v1";
const PREVIEW_LOANS_KEY = "financialapp_preview_loans_v1";

async function fetchTransactionsForMonth(
  monthKey: string
): Promise<ExpenseTransaction[]> {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey);
  if (!match) {
    return [];
  }
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const start = new Date(Date.UTC(year, monthIdx, 1, 0, 0, 0));
  const end = new Date(Date.UTC(year, monthIdx + 1, 1, 0, 0, 0));

  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("transactions")
    .select(
      "id, user_id, account_id, category_id, transaction_type, amount, fee_amount, description, notes, occurred_at"
    )
    .gte("occurred_at", start.toISOString())
    .lt("occurred_at", end.toISOString())
    .order("occurred_at", { ascending: false });

  if (error) {
    throw new Error("No se pudieron cargar los movimientos del período.");
  }

  return (data ?? []).map((raw) => {
    const row = transactionRowSchema.parse(raw);
    return {
      id: row.id,
      userId: row.user_id,
      accountId: row.account_id,
      categoryId: row.category_id,
      transactionType: row.transaction_type,
      amount: roundCurrency(row.amount),
      feeAmount: roundCurrency(row.fee_amount),
      description: row.description,
      notes: row.notes,
      occurredAt: row.occurred_at,
    };
  });
}

export async function loadMonthlyReportDataset(params: {
  userId: string;
  monthKey: string;
  supabaseConfigured: boolean;
}): Promise<MonthlyReportDataset> {
  const { userId, monthKey, supabaseConfigured } = params;
  const referenceDate = getMonthReferenceDate(monthKey);

  if (!supabaseConfigured) {
    const rawAccounts = window.localStorage.getItem(PREVIEW_ACCOUNTS_KEY);
    const rawTx = window.localStorage.getItem(PREVIEW_TRANSACTIONS_KEY);
    const rawInvestments = window.localStorage.getItem(PREVIEW_INVESTMENTS_KEY);
    const rawLoans = window.localStorage.getItem(PREVIEW_LOANS_KEY);

    const accounts: Account[] = rawAccounts
      ? (JSON.parse(rawAccounts) as Account[])
      : [];
    const allTransactions: ExpenseTransaction[] = rawTx
      ? (JSON.parse(rawTx) as ExpenseTransaction[])
      : [];
    const transactions = filterTransactionsByMonth(allTransactions, monthKey);
    const categories = buildDefaultPreviewCategories(userId);
    const investments: InvestmentInstrument[] = rawInvestments
      ? (JSON.parse(rawInvestments) as InvestmentInstrument[])
      : [];
    const loans: PersonalLoan[] = rawLoans
      ? (JSON.parse(rawLoans) as PersonalLoan[])
      : [];

    const summary = computeZeroBasedSummary({
      monthlyIncome: DEFAULT_BUDGET_NUMBERS.monthlyIncome,
      investmentTarget: DEFAULT_BUDGET_NUMBERS.investmentAllocation,
      frozenTarget: DEFAULT_BUDGET_NUMBERS.frozenFamily,
      categories,
      transactions,
    });

    const burnRate = computeDailyBurnRate({
      operableBudgetBase: summary.operableBudgetBase,
      operableSpent: summary.operableSpent,
      referenceDate,
    });

    return {
      monthKey,
      monthLabel: formatMonthLabel(monthKey),
      summary,
      burnRate,
      accounts,
      categories,
      transactions,
      investments,
      loans,
    };
  }

  const [
    targets,
    accounts,
    categories,
    transactions,
    investments,
    loans,
  ] = await Promise.all([
    fetchProfileTargets(userId),
    fetchAccounts(),
    fetchCategories(),
    fetchTransactionsForMonth(monthKey),
    fetchInvestments(),
    fetchLoans(),
  ]);

  const summary = computeZeroBasedSummary({
    monthlyIncome: targets.monthlyIncome,
    investmentTarget: targets.monthlyInvestmentTarget,
    frozenTarget: targets.monthlyFrozenTarget,
    categories,
    transactions,
  });

  const burnRate = computeDailyBurnRate({
    operableBudgetBase: summary.operableBudgetBase,
    operableSpent: summary.operableSpent,
    referenceDate,
  });

  return {
    monthKey,
    monthLabel: formatMonthLabel(monthKey),
    summary,
    burnRate,
    accounts,
    categories,
    transactions,
    investments,
    loans,
  };
}
