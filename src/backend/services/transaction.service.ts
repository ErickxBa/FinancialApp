import { transactionRepository } from "@backend/repositories/transaction.repository";
import type {
  ExpenseTransaction,
  QuickExpenseFormInput,
  QuickShortcut,
  QuickShortcutFormInput,
} from "@shared/types";

export const transactionService = {
  async logExpense(input: QuickExpenseFormInput): Promise<ExpenseTransaction> {
    return transactionRepository.logExpenseRpc(input);
  },

  async undoExpense(transactionId: string): Promise<number> {
    return transactionRepository.undoExpenseRpc(transactionId);
  },

  async listShortcuts(): Promise<QuickShortcut[]> {
    return transactionRepository.listShortcuts();
  },

  async createShortcut(
    input: QuickShortcutFormInput,
    sortOrder: number
  ): Promise<QuickShortcut> {
    return transactionRepository.createShortcut(input, sortOrder);
  },

  async deleteShortcut(shortcutId: string): Promise<void> {
    return transactionRepository.deleteShortcut(shortcutId);
  },
};
