"use client";

import { useCallback, useEffect, useState } from "react";
import {
  createAccount,
  deleteOrArchiveAccount,
  executeAccountTransfer,
  fetchAccounts,
  fetchRecentAccountActivity,
  reconcileAccountBalance,
  updateAccount,
} from "@/features/accounts/services/accountService";
import {
  calculateReconciliationDelta,
  calculateTransferBreakdown,
} from "@/features/accounts/utils/accountMath";
import type {
  Account,
  AccountActivityItem,
  AccountFormInput,
  ReconcileFormInput,
  ReconciliationExecutionResult,
  TransferExecutionResult,
  TransferFormInput,
} from "@/features/accounts/types";
import { addCurrency, roundCurrency, subtractCurrency } from "@/shared/utils/math";

const LOCAL_PREVIEW_STORAGE_KEY = "financialapp_preview_accounts_v1";
const LOCAL_ACTIVITY_STORAGE_KEY = "financialapp_preview_activity_v1";

function buildDefaultPreviewAccounts(userId: string): Account[] {
  const now = new Date().toISOString();
  return [
    {
      id: "preview-pichincha",
      userId,
      name: "Cuenta Principal",
      accountType: "CHECKING",
      institution: "Banco Pichincha",
      balance: 265,
      interbankFee: 0.41,
      isArchived: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "preview-deuna",
      userId,
      name: "Deuna! Pagos",
      accountType: "DIGITAL_WALLET",
      institution: "Deuna!",
      balance: 75,
      interbankFee: 0,
      isArchived: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "preview-cash",
      userId,
      name: "Billetera Efectivo",
      accountType: "CASH",
      institution: "Efectivo",
      balance: 50,
      interbankFee: 0,
      isArchived: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "preview-frozen",
      userId,
      name: "Fondo Familiar Congelado",
      accountType: "FROZEN_SAVINGS",
      institution: "Banco Bolivariano",
      balance: 10,
      interbankFee: 0.41,
      isArchived: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "preview-investment",
      userId,
      name: "Bóveda de Crecimiento",
      accountType: "INVESTMENT_VAULT",
      institution: "Banco Pichincha",
      balance: 200,
      interbankFee: 0,
      isArchived: false,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function useAccounts(userId: string, supabaseConfigured: boolean) {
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
      const savedAccounts = window.localStorage.getItem(
        LOCAL_PREVIEW_STORAGE_KEY
      );
      const savedActivity = window.localStorage.getItem(
        LOCAL_ACTIVITY_STORAGE_KEY
      );
      if (savedAccounts) {
        setAccounts(JSON.parse(savedAccounts) as Account[]);
      } else {
        const seeded = buildDefaultPreviewAccounts(userId);
        window.localStorage.setItem(
          LOCAL_PREVIEW_STORAGE_KEY,
          JSON.stringify(seeded)
        );
        setAccounts(seeded);
      }

      if (savedActivity) {
        setRecentActivity(JSON.parse(savedActivity) as AccountActivityItem[]);
      } else {
        setRecentActivity([]);
      }
      setLoading(false);
      return;
    }

    try {
      const [fetchedAccounts, fetchedActivity] = await Promise.all([
        fetchAccounts(),
        fetchRecentAccountActivity(),
      ]);
      setAccounts(fetchedAccounts);
      setRecentActivity(fetchedActivity);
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
        LOCAL_PREVIEW_STORAGE_KEY,
        JSON.stringify(nextAccounts)
      );
      if (nextActivity !== undefined) {
        window.localStorage.setItem(
          LOCAL_ACTIVITY_STORAGE_KEY,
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
        return created;
      }

      const created = await createAccount(userId, input);
      await loadData();
      return created;
    },
    [accounts, loadData, persistPreviewState, supabaseConfigured, userId]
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
        return;
      }

      await updateAccount(accountId, input);
      await loadData();
    },
    [accounts, loadData, persistPreviewState, supabaseConfigured]
  );

  const handleRemoveAccount = useCallback(
    async (accountId: string): Promise<"deleted" | "archived"> => {
      if (!supabaseConfigured) {
        const nextAccounts = accounts.filter((acc) => acc.id !== accountId);
        setAccounts(nextAccounts);
        persistPreviewState(nextAccounts);
        return "deleted";
      }

      const outcome = await deleteOrArchiveAccount(accountId);
      await loadData();
      return outcome;
    },
    [accounts, loadData, persistPreviewState, supabaseConfigured]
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

      const result = await executeAccountTransfer(input);
      await loadData();
      return result;
    },
    [accounts, loadData, persistPreviewState, recentActivity, supabaseConfigured]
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

        return {
          reconciled: true,
          accountId: account.id,
          previousBalance: calc.previousBalance,
          newBalance: calc.realBalance,
          delta: calc.delta,
          transactionId: txId,
        };
      }

      const result = await reconcileAccountBalance(input);
      await loadData();
      return result;
    },
    [accounts, loadData, persistPreviewState, recentActivity, supabaseConfigured]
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
