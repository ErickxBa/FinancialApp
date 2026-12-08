"use client";

import { useCallback, useEffect, useState } from "react";
import {
  computeDailyBurnRate,
  computeZeroBasedSummary,
} from "@backend/domain/burn-rate.engine";
import {
  filterTransactionsByMonth,
  formatMonthLabel,
  getCurrentMonthKey,
  getMonthReferenceDate,
} from "@backend/domain/report.engine";
import { apiRequest } from "@frontend/lib/api-client";
import {
  PREVIEW_ACCOUNTS_KEY,
  PREVIEW_INVESTMENTS_KEY,
  PREVIEW_LOANS_KEY,
  PREVIEW_TRANSACTIONS_KEY,
  buildDefaultPreviewCategories,
} from "@frontend/lib/preview-defaults";
import { DEFAULT_BUDGET_NUMBERS } from "@shared/constants/finance.constants";
import type {
  Account,
  ExpenseTransaction,
  InvestmentInstrument,
  MonthlyReportDataset,
  PersonalLoan,
} from "@shared/types";

export function useReports(userId: string, supabaseConfigured: boolean) {
  const [monthKey, setMonthKey] = useState<string>(() => getCurrentMonthKey());
  const [dataset, setDataset] = useState<MonthlyReportDataset | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const refreshReport = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      if (!supabaseConfigured) {
        const referenceDate = getMonthReferenceDate(monthKey);
        const rawAccounts = window.localStorage.getItem(PREVIEW_ACCOUNTS_KEY);
        const rawTx = window.localStorage.getItem(PREVIEW_TRANSACTIONS_KEY);
        const rawInvestments = window.localStorage.getItem(
          PREVIEW_INVESTMENTS_KEY
        );
        const rawLoans = window.localStorage.getItem(PREVIEW_LOANS_KEY);

        const accounts: Account[] = rawAccounts
          ? (JSON.parse(rawAccounts) as Account[])
          : [];
        const allTransactions: ExpenseTransaction[] = rawTx
          ? (JSON.parse(rawTx) as ExpenseTransaction[])
          : [];
        const transactions = filterTransactionsByMonth(
          allTransactions,
          monthKey
        );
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

        setDataset({
          monthKey,
          monthLabel: formatMonthLabel(monthKey),
          summary,
          burnRate,
          accounts,
          categories,
          transactions,
          investments,
          loans,
        });
        setLoading(false);
        return;
      }

      const data = await apiRequest<MonthlyReportDataset>(
        `/api/reports?month=${encodeURIComponent(monthKey)}`
      );
      setDataset(data);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "No se pudieron cargar los datos del reporte."
      );
    } finally {
      setLoading(false);
    }
  }, [monthKey, supabaseConfigured, userId]);

  useEffect(() => {
    void refreshReport();
  }, [refreshReport]);

  return {
    monthKey,
    setMonthKey,
    dataset,
    loading,
    errorMessage,
    refreshReport,
  };
}
