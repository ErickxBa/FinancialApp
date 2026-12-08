"use client";

import { useCallback, useEffect, useState } from "react";
import { advanceNextDueDate } from "@backend/domain/reminder.engine";
import { applyExpenseToState } from "@backend/domain/undo.engine";
import { apiRequest } from "@frontend/lib/api-client";
import {
  PREVIEW_ACCOUNTS_KEY,
  PREVIEW_REMINDERS_KEY,
  PREVIEW_TRANSACTIONS_KEY,
  buildDefaultPreviewReminders,
} from "@frontend/lib/preview-defaults";
import { useQuickExpense } from "@frontend/providers/QuickExpenseProvider";
import type {
  Account,
  BudgetCategory,
  ExpenseTransaction,
  PayReminderExecutionResult,
  RecurringReminder,
  ReminderFormInput,
} from "@shared/types";
import { roundCurrency } from "@shared/utils/math";

const REMINDERS_SEEDED_PREFIX = "financialapp_reminders_seeded_v1_";

export function useReminders(params: {
  userId: string;
  supabaseConfigured: boolean;
  categories: readonly BudgetCategory[];
  accounts: readonly Account[];
}) {
  const { userId, supabaseConfigured, categories, accounts } = params;
  const { notifyDataChanged, refreshCounter } = useQuickExpense();
  const [reminders, setReminders] = useState<RecurringReminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadReminders = useCallback(async () => {
    setErrorMessage(null);

    if (!supabaseConfigured) {
      const raw = window.localStorage.getItem(PREVIEW_REMINDERS_KEY);
      const seededFlag = window.localStorage.getItem(
        `${REMINDERS_SEEDED_PREFIX}${userId}`
      );
      let list: RecurringReminder[] = raw
        ? (JSON.parse(raw) as RecurringReminder[])
        : [];

      if (list.length === 0 && !seededFlag && categories.length > 0) {
        const defaultAccountId = accounts[0]?.id ?? null;
        list = buildDefaultPreviewReminders(
          userId,
          categories,
          defaultAccountId
        );
        window.localStorage.setItem(
          PREVIEW_REMINDERS_KEY,
          JSON.stringify(list)
        );
        window.localStorage.setItem(
          `${REMINDERS_SEEDED_PREFIX}${userId}`,
          "1"
        );
      }

      setReminders(list);
      setLoading(false);
      return;
    }

    try {
      const seededFlag = window.localStorage.getItem(
        `${REMINDERS_SEEDED_PREFIX}${userId}`
      );
      const query = seededFlag ? "" : "?seed=1";
      const data = await apiRequest<{ reminders: RecurringReminder[] }>(
        `/api/budget/reminders${query}`
      );

      if (!seededFlag) {
        window.localStorage.setItem(
          `${REMINDERS_SEEDED_PREFIX}${userId}`,
          "1"
        );
      }
      setReminders(data.reminders);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "No se pudieron cargar los recordatorios."
      );
    } finally {
      setLoading(false);
    }
  }, [accounts, categories, supabaseConfigured, userId]);

  useEffect(() => {
    void loadReminders();
  }, [loadReminders, refreshCounter]);

  const handleCreate = useCallback(
    async (input: ReminderFormInput) => {
      if (!supabaseConfigured) {
        const created: RecurringReminder = {
          id: `preview-rem-${crypto.randomUUID()}`,
          userId,
          title: input.title,
          amount: roundCurrency(input.amount),
          dueDay: input.dueDay,
          nextDueDate: input.nextDueDate,
          categoryId: input.categoryId ? input.categoryId : null,
          accountId: input.accountId ? input.accountId : null,
          lastPaidMonth: null,
          isActive: true,
          notes: input.notes ? input.notes : null,
        };
        const next = [...reminders, created].sort((a, b) =>
          a.nextDueDate.localeCompare(b.nextDueDate)
        );
        setReminders(next);
        window.localStorage.setItem(
          PREVIEW_REMINDERS_KEY,
          JSON.stringify(next)
        );
        return;
      }

      await apiRequest("/api/budget/reminders", {
        method: "POST",
        body: JSON.stringify(input),
      });
      await loadReminders();
    },
    [loadReminders, reminders, supabaseConfigured, userId]
  );

  const handleUpdate = useCallback(
    async (reminderId: string, input: ReminderFormInput) => {
      if (!supabaseConfigured) {
        const next = reminders
          .map((item) =>
            item.id === reminderId
              ? {
                  ...item,
                  title: input.title,
                  amount: roundCurrency(input.amount),
                  dueDay: input.dueDay,
                  nextDueDate: input.nextDueDate,
                  categoryId: input.categoryId ? input.categoryId : null,
                  accountId: input.accountId ? input.accountId : null,
                  notes: input.notes ? input.notes : null,
                }
              : item
          )
          .sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate));
        setReminders(next);
        window.localStorage.setItem(
          PREVIEW_REMINDERS_KEY,
          JSON.stringify(next)
        );
        return;
      }

      await apiRequest(`/api/budget/reminders/${reminderId}`, {
        method: "PATCH",
        body: JSON.stringify(input),
      });
      await loadReminders();
    },
    [loadReminders, reminders, supabaseConfigured]
  );

  const handleDelete = useCallback(
    async (reminderId: string) => {
      if (!supabaseConfigured) {
        const next = reminders.filter((item) => item.id !== reminderId);
        setReminders(next);
        window.localStorage.setItem(
          PREVIEW_REMINDERS_KEY,
          JSON.stringify(next)
        );
        return;
      }

      await apiRequest(`/api/budget/reminders/${reminderId}`, {
        method: "DELETE",
      });
      await loadReminders();
    },
    [loadReminders, reminders, supabaseConfigured]
  );

  const handleMarkAsPaid = useCallback(
    async (reminder: RecurringReminder): Promise<string> => {
      const targetAccountId = reminder.accountId ?? accounts[0]?.id ?? null;
      if (!targetAccountId) {
        throw new Error("Crea una cuenta antes de marcar el pago.");
      }

      if (!supabaseConfigured) {
        const rawAccounts = window.localStorage.getItem(PREVIEW_ACCOUNTS_KEY);
        const currentAccounts: Account[] = rawAccounts
          ? (JSON.parse(rawAccounts) as Account[])
          : [...accounts];
        const targetAcc = currentAccounts.find(
          (a) => a.id === targetAccountId
        );
        if (!targetAcc) {
          throw new Error("Cuenta de pago no encontrada.");
        }
        if (targetAcc.balance < reminder.amount) {
          throw new Error(
            "Saldo insuficiente en la cuenta seleccionada para pagar este compromiso."
          );
        }

        const rawTx = window.localStorage.getItem(PREVIEW_TRANSACTIONS_KEY);
        const currentTx: ExpenseTransaction[] = rawTx
          ? (JSON.parse(rawTx) as ExpenseTransaction[])
          : [];

        const newTx: ExpenseTransaction = {
          id: `preview-rem-pay-${crypto.randomUUID()}`,
          userId,
          accountId: targetAccountId,
          categoryId: reminder.categoryId,
          transactionType: "EXPENSE",
          amount: reminder.amount,
          feeAmount: 0,
          description: reminder.title,
          notes: reminder.notes,
          occurredAt: new Date().toISOString(),
        };

        const updatedState = applyExpenseToState(
          currentAccounts,
          currentTx,
          newTx
        );
        window.localStorage.setItem(
          PREVIEW_ACCOUNTS_KEY,
          JSON.stringify(updatedState.accounts)
        );
        window.localStorage.setItem(
          PREVIEW_TRANSACTIONS_KEY,
          JSON.stringify(updatedState.transactions)
        );

        const nextDueDate = advanceNextDueDate(
          reminder.nextDueDate,
          reminder.dueDay
        );
        const paidMonth = reminder.nextDueDate.slice(0, 7);

        const nextReminders = reminders.map((item) =>
          item.id === reminder.id
            ? { ...item, nextDueDate, lastPaidMonth: paidMonth }
            : item
        );
        setReminders(nextReminders);
        window.localStorage.setItem(
          PREVIEW_REMINDERS_KEY,
          JSON.stringify(nextReminders)
        );
        notifyDataChanged();
        return nextDueDate;
      }

      const result = await apiRequest<PayReminderExecutionResult>(
        `/api/budget/reminders/${reminder.id}/pay`,
        {
          method: "POST",
          body: JSON.stringify({ accountId: targetAccountId }),
        }
      );
      notifyDataChanged();
      await loadReminders();
      return result.nextDueDate;
    },
    [
      accounts,
      loadReminders,
      notifyDataChanged,
      reminders,
      supabaseConfigured,
      userId,
    ]
  );

  return {
    reminders,
    loading,
    errorMessage,
    createReminder: handleCreate,
    updateReminder: handleUpdate,
    deleteReminder: handleDelete,
    markReminderAsPaid: handleMarkAsPaid,
  };
}
