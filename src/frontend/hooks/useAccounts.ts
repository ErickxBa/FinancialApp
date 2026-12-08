"use client";

import { useCallback, useEffect, useState } from "react";
import { calculateReconciliationDelta } from "@backend/domain/reconciliation.engine";
import { calculateTransferBreakdown } from "@backend/domain/transfer.rules";
import { apiRequest } from "@frontend/lib/api-client";
import {
  PREVIEW_ACCOUNTS_KEY,
  PREVIEW_ACTIVITY_KEY,
  buildDefaultPreviewAccounts,
} from "@frontend/lib/preview-defaults";
import { useQuickExpense } from "@frontend/providers/QuickExpenseProvider";
import type {
  Account,
  AccountActivityItem,
  AccountFormInput,
  ReconcileFormInput,
  ReconciliationExecutionResult,
  TransferExecutionResult,
  TransferFormInput,
} from "@shared/types";
import { addCurrency, roundCurrency, subtractCurrency } from "@shared/utils/math";

export function useAccounts(userId: string, supabaseConfigured: boolean) {
  const { notifyDataChanged } = useQuickExpense();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [recentActivity, setRecentActivity] = useState<AccountActivityItem[]>(
    []
  );
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);

    if (!supabaseConfigured) {
      const savedAccounts = window.localStorage.getItem(PREVIEW_ACCOUNTS_KEY);
      const savedActivity = window.localStorage.getItem(PREVIEW_ACTIVITY_KEY);
      if (savedAccounts) {
        setAccounts(JSON.parse(savedAccounts) as Account[]);
      } else {
        const seeded = buildDefaultPreviewAccounts(userId);
        window.localStorage.setItem(
          PREVIEW_ACCOUNTS_KEY,
          JSON.stringify(seeded)
        );
        setAccounts(seeded);
      }

      setRecentActivity(
        savedActivity ? (JSON.parse(savedActivity) as AccountActivityItem[]) : []
      );
      setLoading(false);
      return;
    }

    try {
      const data = await apiRequest<{
        accounts: Account[];
        recentActivity: AccountActivityItem[];
      }>("/api/accounts");
      setAccounts(data.accounts);
      setRecentActivity(data.recentActivity);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Error inesperado al cargar las cuentas."
      );
    } finally {
      setLoading(false);
    }
  }, [supabaseConfigured, userId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const persistPreviewState = useCallback(
    (nextAccounts: Account[], nextActivity?: AccountActivityItem[]) => {
      window.localStorage.setItem(
        PREVIEW_ACCOUNTS_KEY,
        JSON.stringify(nextAccounts)
      );
      if (nextActivity !== undefined) {
        window.localStorage.setItem(
          PREVIEW_ACTIVITY_KEY,
          JSON.stringify(nextActivity)
        );
      }
    },
    []
  );

  const handleCreateAccount = useCallback(
    async (input: AccountFormInput) => {
      if (!supabaseConfigured) {
        const now = new Date().toISOString();
        const created: Account = {
          id: `preview-${crypto.randomUUID()}`,
          userId,
          name: input.name,
          accountType: input.accountType,
          institution: input.institution,
          balance: roundCurrency(input.balance),
          interbankFee: roundCurrency(input.interbankFee),
          isArchived: false,
          createdAt: now,
          updatedAt: now,
        };
        const nextAccounts = [...accounts, created];
        setAccounts(nextAccounts);
        persistPreviewState(nextAccounts);
        notifyDataChanged();
        return created;
      }

      const created = await apiRequest<Account>("/api/accounts", {
        method: "POST",
        body: JSON.stringify(input),
      });
      notifyDataChanged();
      await loadData();
      return created;
    },
    [
      accounts,
      loadData,
      notifyDataChanged,
      persistPreviewState,
      supabaseConfigured,
      userId,
    ]
  );

  const handleUpdateAccount = useCallback(
    async (accountId: string, input: AccountFormInput) => {
      if (!supabaseConfigured) {
        const now = new Date().toISOString();
        const nextAccounts = accounts.map((acc) =>
          acc.id === accountId
            ? {
                ...acc,
                name: input.name,
                accountType: input.accountType,
                institution: input.institution,
                balance: roundCurrency(input.balance),
                interbankFee: roundCurrency(input.interbankFee),
                updatedAt: now,
              }
            : acc
        );
        setAccounts(nextAccounts);
        persistPreviewState(nextAccounts);
        notifyDataChanged();
        return;
      }

      await apiRequest(`/api/accounts/${accountId}`, {
        method: "PATCH",
        body: JSON.stringify(input),
      });
      notifyDataChanged();
      await loadData();
    },
    [
      accounts,
      loadData,
      notifyDataChanged,
      persistPreviewState,
      supabaseConfigured,
    ]
  );

  const handleRemoveAccount = useCallback(
    async (accountId: string): Promise<"deleted" | "archived"> => {
      if (!supabaseConfigured) {
        const nextAccounts = accounts.filter((acc) => acc.id !== accountId);
        setAccounts(nextAccounts);
        persistPreviewState(nextAccounts);
        notifyDataChanged();
        return "deleted";
      }

      const res = await apiRequest<{ outcome: "deleted" | "archived" }>(
        `/api/accounts/${accountId}`,
        { method: "DELETE" }
      );
      notifyDataChanged();
      await loadData();
      return res.outcome;
    },
    [
      accounts,
      loadData,
      notifyDataChanged,
      persistPreviewState,
      supabaseConfigured,
    ]
  );

  const handleTransfer = useCallback(
    async (input: TransferFormInput): Promise<TransferExecutionResult> => {
      if (!supabaseConfigured) {
        const source = accounts.find((a) => a.id === input.sourceAccountId);
        const target = accounts.find((a) => a.id === input.targetAccountId);
        if (!source || !target) {
          throw new Error("Cuenta de origen o destino no encontrada.");
        }

        const breakdown = calculateTransferBreakdown(
          source,
          target,
          input.amount
        );
        if (source.balance < breakdown.totalDebited) {
          throw new Error(
            "Saldo insuficiente en la cuenta de origen para cubrir el monto y la comisión."
          );
        }

        const sourceNewBalance = subtractCurrency(
          source.balance,
          breakdown.totalDebited
        );
        const targetNewBalance = addCurrency(target.balance, breakdown.amount);
        const now = new Date().toISOString();
        const txId = `preview-tx-${crypto.randomUUID()}`;

        const nextAccounts = accounts.map((acc) => {
          if (acc.id === source.id) {
            return { ...acc, balance: sourceNewBalance, updatedAt: now };
          }
          if (acc.id === target.id) {
            return { ...acc, balance: targetNewBalance, updatedAt: now };
          }
          return acc;
        });

        const nextActivity: AccountActivityItem[] = [
          {
            id: txId,
            accountId: source.id,
            targetAccountId: target.id,
            transactionType: "TRANSFER",
            amount: breakdown.amount,
            feeAmount: breakdown.feeAmount,
            description:
              input.description.trim() || "Transferencia entre cuentas",
            notes: input.notes.trim() || null,
            occurredAt: now,
          },
          ...recentActivity,
        ].slice(0, 12);

        setAccounts(nextAccounts);
        setRecentActivity(nextActivity);
        persistPreviewState(nextAccounts, nextActivity);
        notifyDataChanged();

        return {
          transactionId: txId,
          sourceAccountId: source.id,
          targetAccountId: target.id,
          amount: breakdown.amount,
          feeAmount: breakdown.feeAmount,
          totalDebited: breakdown.totalDebited,
          sourceNewBalance,
          targetNewBalance,
        };
      }

      const result = await apiRequest<TransferExecutionResult>(
        "/api/accounts/transfer",
        {
          method: "POST",
          body: JSON.stringify(input),
        }
      );
      notifyDataChanged();
      await loadData();
      return result;
    },
    [
      accounts,
      loadData,
      notifyDataChanged,
      persistPreviewState,
      recentActivity,
      supabaseConfigured,
    ]
  );

  const handleReconcile = useCallback(
    async (
      input: ReconcileFormInput
    ): Promise<ReconciliationExecutionResult> => {
      if (!supabaseConfigured) {
        const account = accounts.find((a) => a.id === input.accountId);
        if (!account) {
          throw new Error("Cuenta no encontrada.");
        }

        const calc = calculateReconciliationDelta(
          account.balance,
          input.realBalance
        );
        if (!calc.hasDifference) {
          return {
            reconciled: false,
            accountId: account.id,
            previousBalance: calc.previousBalance,
            newBalance: calc.realBalance,
            delta: 0,
            transactionId: null,
          };
        }

        const now = new Date().toISOString();
        const txId = `preview-adj-${crypto.randomUUID()}`;

        const nextAccounts = accounts.map((acc) =>
          acc.id === account.id
            ? { ...acc, balance: calc.realBalance, updatedAt: now }
            : acc
        );

        const nextActivity: AccountActivityItem[] = [
          {
            id: txId,
            accountId: account.id,
            targetAccountId: null,
            transactionType: "ADJUSTMENT",
            amount: calc.delta,
            feeAmount: 0,
            description: "Ajuste de conciliación",
            notes: input.notes.trim() || null,
            occurredAt: now,
          },
          ...recentActivity,
        ].slice(0, 12);

        setAccounts(nextAccounts);
        setRecentActivity(nextActivity);
        persistPreviewState(nextAccounts, nextActivity);
        notifyDataChanged();

        return {
          reconciled: true,
          accountId: account.id,
          previousBalance: calc.previousBalance,
          newBalance: calc.realBalance,
          delta: calc.delta,
          transactionId: txId,
        };
      }

      const result = await apiRequest<ReconciliationExecutionResult>(
        "/api/accounts/reconcile",
        {
          method: "POST",
          body: JSON.stringify(input),
        }
      );
      notifyDataChanged();
      await loadData();
      return result;
    },
    [
      accounts,
      loadData,
      notifyDataChanged,
      persistPreviewState,
      recentActivity,
      supabaseConfigured,
    ]
  );

  return {
    accounts,
    recentActivity,
    loading,
    errorMessage,
    refresh: loadData,
    createAccount: handleCreateAccount,
    updateAccount: handleUpdateAccount,
    removeAccount: handleRemoveAccount,
    executeTransfer: handleTransfer,
    reconcileAccount: handleReconcile,
  };
}
