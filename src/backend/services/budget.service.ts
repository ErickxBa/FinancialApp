import { getCurrentMonthKey } from "@backend/domain/report.engine";
import { accountRepository } from "@backend/repositories/account.repository";
import { budgetRepository } from "@backend/repositories/budget.repository";
import { transactionRepository } from "@backend/repositories/transaction.repository";
import type {
  Account,
  BudgetCategory,
  ExpenseTransaction,
  MonthlyProfileTargets,
  QuickShortcut,
} from "@shared/types";

export interface BudgetDashboardPayload {
  targets: MonthlyProfileTargets;
  categories: BudgetCategory[];
  accounts: Account[];
  transactions: ExpenseTransaction[];
  shortcuts: QuickShortcut[];
}

export const budgetService = {
  async getDashboardData(seedShortcutsIfEmpty: boolean): Promise<BudgetDashboardPayload> {
    const monthKey = getCurrentMonthKey();
    const [targets, categories, accounts, transactions, initialShortcuts] =
      await Promise.all([
        budgetRepository.getProfileTargets(),
        budgetRepository.listCategories(),
        accountRepository.listActive(),
        transactionRepository.listByMonth(monthKey),
        transactionRepository.listShortcuts(),
      ]);

    let shortcuts = initialShortcuts;
    if (seedShortcutsIfEmpty && shortcuts.length === 0) {
      const defaultAccountId = accounts[0]?.id ?? null;
      shortcuts = await transactionRepository.seedDefaultShortcuts(
        categories,
        defaultAccountId
      );
    }

    return {
      targets,
      categories,
      accounts,
      transactions,
      shortcuts,
    };
  },

  async updateCommitments(
    utilitiesAmount: number,
    subscriptionsAmount: number
  ): Promise<{ categories: BudgetCategory[] }> {
    const categories = await budgetRepository.updateFixedCommitments(
      utilitiesAmount,
      subscriptionsAmount
    );
    return { categories };
  },
};
