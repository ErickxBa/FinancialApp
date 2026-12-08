import type { Account } from "@/features/accounts/types";
import { UNDO_WINDOW_MS, type ExpenseTransaction } from "@/features/transactions/types";
import { addCurrency, roundCurrency, subtractCurrency } from "@/shared/utils/math";

export interface RevertedExpenseSnapshot {
  accounts: Account[];
  transactions: ExpenseTransaction[];
  revertedTransaction: ExpenseTransaction | null;
}

export function applyExpenseToState(
  accounts: readonly Account[],
  transactions: readonly ExpenseTransaction[],
  newExpense: ExpenseTransaction
): { accounts: Account[]; transactions: ExpenseTransaction[] } {
  const normalizedAmount = roundCurrency(newExpense.amount);

  const nextAccounts = accounts.map((acc) => {
    if (acc.id !== newExpense.accountId) {
      return acc;
    }
    return {
      ...acc,
      balance: subtractCurrency(acc.balance, normalizedAmount),
    };
  });

  const nextTransactions = [
    { ...newExpense, amount: normalizedAmount },
    ...transactions,
  ];

  return {
    accounts: nextAccounts,
    transactions: nextTransactions,
  };
}

export function revertExpenseFromState(
  accounts: readonly Account[],
  transactions: readonly ExpenseTransaction[],
  transactionId: string
): RevertedExpenseSnapshot {
  const target = transactions.find((tx) => tx.id === transactionId) ?? null;

  if (!target) {
    return {
      accounts: [...accounts],
      transactions: [...transactions],
      revertedTransaction: null,
    };
  }

  const nextAccounts = accounts.map((acc) => {
    if (acc.id !== target.accountId) {
      return acc;
    }
    return {
      ...acc,
      balance: addCurrency(acc.balance, target.amount),
    };
  });

  const nextTransactions = transactions.filter((tx) => tx.id !== transactionId);

  return {
    accounts: nextAccounts,
    transactions: nextTransactions,
    revertedTransaction: target,
  };
}

export function isUndoWindowActive(
  createdAtMs: number,
  nowMs: number,
  windowMs: number = UNDO_WINDOW_MS
): boolean {
  const elapsed = nowMs - createdAtMs;
  return elapsed >= 0 && elapsed < windowMs;
}
