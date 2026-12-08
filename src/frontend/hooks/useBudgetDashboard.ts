"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  computeCategoryProgress,
  computeDailyBurnRate,
  computeZeroBasedSummary,
} from "@backend/domain/burn-rate.engine";
import { apiRequest } from "@frontend/lib/api-client";
import {
  PREVIEW_ACCOUNTS_KEY,
  PREVIEW_SHORTCUTS_KEY,
  PREVIEW_TRANSACTIONS_KEY,
  buildDefaultPreviewCategories,
  buildDefaultPreviewShortcuts,
} from "@frontend/lib/preview-defaults";
import { useQuickExpense } from "@frontend/providers/QuickExpenseProvider";
import { DEFAULT_BUDGET_NUMBERS } from "@shared/constants/finance.constants";
import type {
  Account,
  BudgetCategory,
  ExpenseTransaction,
  MonthlyProfileTargets,
  QuickShortcut,
  QuickShortcutFormInput,
} from "@shared/types";
import { roundCurrency } from "@shared/utils/math";

const SHORTCUTS_SEEDED_PREFIX = "financialapp_shortcuts_seeded_v1_";

export function useBudgetDashboard(
  userId: string,
  supabaseConfigured: boolean
) {
  const { refreshCounter, submitExpense, accounts: contextAccounts } =
    useQuickExpense();

  const [targets, setTargets] = useState<MonthlyProfileTargets>({
    monthlyIncome: DEFAULT_BUDGET_NUMBERS.monthlyIncome,
    monthlyInvestmentTarget: DEFAULT_BUDGET_NUMBERS.investmentAllocation,
    monthlyFrozenTarget: DEFAULT_BUDGET_NUMBERS.frozenFamily,
  });
  const [categories, setCategories] = useState<BudgetCategory[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactions, setTransactions] = useState<ExpenseTransaction[]>([]);
  const [shortcuts, setShortcuts] = useState<QuickShortcut[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setErrorMessage(null);

    if (!supabaseConfigured) {
      const previewCategories = buildDefaultPreviewCategories(userId);
      const rawAccounts = window.localStorage.getItem(PREVIEW_ACCOUNTS_KEY);
      const previewAccounts: Account[] = rawAccounts
        ? (JSON.parse(rawAccounts) as Account[])
        : contextAccounts;

      const rawTx = window.localStorage.getItem(PREVIEW_TRANSACTIONS_KEY);
      const previewTransactions: ExpenseTransaction[] = rawTx
        ? (JSON.parse(rawTx) as ExpenseTransaction[])
        : [];

      const seededFlag = window.localStorage.getItem(
        `${SHORTCUTS_SEEDED_PREFIX}${userId}`
      );
      const rawShortcuts = window.localStorage.getItem(PREVIEW_SHORTCUTS_KEY);
      let previewShortcuts: QuickShortcut[] = rawShortcuts
        ? (JSON.parse(rawShortcuts) as QuickShortcut[])
        : [];

      if (previewShortcuts.length === 0 && !seededFlag) {
        const defaultAccountId = previewAccounts[0]?.id ?? null;
        previewShortcuts = buildDefaultPreviewShortcuts(
          userId,
          previewCategories,
          defaultAccountId
        );
        window.localStorage.setItem(
          PREVIEW_SHORTCUTS_KEY,
          JSON.stringify(previewShortcuts)
        );
        window.localStorage.setItem(
          `${SHORTCUTS_SEEDED_PREFIX}${userId}`,
          "1"
        );
      }

      setCategories(previewCategories);
      setAccounts(previewAccounts);
      setTransactions(previewTransactions);
      setShortcuts(previewShortcuts);
      setLoading(false);
      return;
    }

    try {
      const seededFlag = window.localStorage.getItem(
        `${SHORTCUTS_SEEDED_PREFIX}${userId}`
      );
      const query = seededFlag ? "" : "?seedShortcuts=1";
      const data = await apiRequest<{
        targets: MonthlyProfileTargets;
        categories: BudgetCategory[];
        accounts: Account[];
        transactions: ExpenseTransaction[];
        shortcuts: QuickShortcut[];
      }>(`/api/budget${query}`);

      if (!seededFlag) {
        window.localStorage.setItem(
          `${SHORTCUTS_SEEDED_PREFIX}${userId}`,
          "1"
        );
      }

      setTargets(data.targets);
      setCategories(data.categories);
      setAccounts(data.accounts);
      setTransactions(data.transactions);
      setShortcuts(data.shortcuts);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "No se pudo cargar el panel de presupuesto."
      );
    } finally {
      setLoading(false);
    }
  }, [contextAccounts, supabaseConfigured, userId]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard, refreshCounter]);

  const summary = useMemo(
    () =>
      computeZeroBasedSummary({
        monthlyIncome: targets.monthlyIncome,
        investmentTarget: targets.monthlyInvestmentTarget,
        frozenTarget: targets.monthlyFrozenTarget,
        categories,
        transactions,
      }),
    [categories, targets, transactions]
  );

  const burnRate = useMemo(
    () =>
      computeDailyBurnRate({
        operableBudgetBase: summary.operableBudgetBase,
        operableSpent: summary.operableSpent,
        referenceDate: new Date(),
      }),
    [summary.operableBudgetBase, summary.operableSpent]
  );

  const categoryProgress = useMemo(
    () => computeCategoryProgress(categories, transactions),
    [categories, transactions]
  );

  const handleTriggerShortcut = useCallback(
    async (shortcut: QuickShortcut) => {
      const fallbackAccountId =
        shortcut.accountId ??
        accounts.find(
          (a) =>
            a.accountType === "CHECKING" ||
            a.accountType === "CASH" ||
            a.accountType === "DIGITAL_WALLET"
        )?.id ??
        accounts[0]?.id;

      if (!fallbackAccountId) {
        throw new Error("Crea una cuenta antes de registrar un gasto.");
      }

      const fallbackCategoryId =
        shortcut.categoryId ??
        categories.find((c) => c.bucketType === "ESSENTIAL")?.id ??
        categories[0]?.id;

      if (!fallbackCategoryId) {
        throw new Error("No hay categorías disponibles.");
      }

      await submitExpense(
        {
          amount: shortcut.amount,
          categoryId: fallbackCategoryId,
          accountId: fallbackAccountId,
          description: shortcut.label,
          notes: "",
        },
        shortcut.label
      );
    },
    [accounts, categories, submitExpense]
  );

  const handleCreateShortcut = useCallback(
    async (input: QuickShortcutFormInput) => {
      if (!supabaseConfigured) {
        const created: QuickShortcut = {
          id: `preview-shortcut-${crypto.randomUUID()}`,
          userId,
          label: input.label,
          amount: roundCurrency(input.amount),
          categoryId: input.categoryId,
          accountId: input.accountId,
          icon: input.icon,
          sortOrder: shortcuts.length + 1,
        };
        const next = [...shortcuts, created];
        setShortcuts(next);
        window.localStorage.setItem(
          PREVIEW_SHORTCUTS_KEY,
          JSON.stringify(next)
        );
        return;
      }

      await apiRequest<QuickShortcut>("/api/transactions/shortcuts", {
        method: "POST",
        body: JSON.stringify({
          ...input,
          sortOrder: shortcuts.length + 1,
        }),
      });
      await loadDashboard();
    },
    [loadDashboard, shortcuts, supabaseConfigured, userId]
  );

  const handleDeleteShortcut = useCallback(
    async (shortcutId: string) => {
      if (!supabaseConfigured) {
        const next = shortcuts.filter((s) => s.id !== shortcutId);
        setShortcuts(next);
        window.localStorage.setItem(
          PREVIEW_SHORTCUTS_KEY,
          JSON.stringify(next)
        );
        return;
      }

      await apiRequest(`/api/transactions/shortcuts/${shortcutId}`, {
        method: "DELETE",
      });
      await loadDashboard();
    },
    [loadDashboard, shortcuts, supabaseConfigured]
  );

  const handleUpdateCommitments = useCallback(
    async (utilitiesAmount: number, subscriptionsAmount: number) => {
      if (!supabaseConfigured) {
        const nextCategories = categories.map((cat) => {
          if (cat.bucketType !== "FIXED") {
            return cat;
          }
          if (cat.name.toLowerCase().includes("servicio")) {
            return { ...cat, monthlyBudget: utilitiesAmount };
          }
          if (cat.name.toLowerCase().includes("suscrip")) {
            return { ...cat, monthlyBudget: subscriptionsAmount };
          }
          return cat;
        });
        setCategories(nextCategories);
        window.localStorage.setItem(
          "financialapp_preview_categories",
          JSON.stringify(nextCategories)
        );
        return;
      }

      const data = await apiRequest<{ categories: BudgetCategory[] }>(
        "/api/budget",
        {
          method: "PATCH",
          body: JSON.stringify({
            utilitiesAmount,
            subscriptionsAmount,
            confirmLiquidityImpact: true,
          }),
        }
      );
      setCategories(data.categories);
    },
    [categories, supabaseConfigured]
  );

  return {
    loading,
    errorMessage,
    summary,
    burnRate,
    categoryProgress,
    categories,
    accounts,
    transactions,
    shortcuts,
    triggerShortcut: handleTriggerShortcut,
    createShortcut: handleCreateShortcut,
    deleteShortcut: handleDeleteShortcut,
    updateCommitments: handleUpdateCommitments,
  };
}
