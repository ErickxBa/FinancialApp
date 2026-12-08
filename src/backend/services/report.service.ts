import {
  computeDailyBurnRate,
  computeZeroBasedSummary,
} from "@backend/domain/burn-rate.engine";
import {
  formatMonthLabel,
  getCurrentMonthKey,
  getMonthReferenceDate,
} from "@backend/domain/report.engine";
import { accountRepository } from "@backend/repositories/account.repository";
import { budgetRepository } from "@backend/repositories/budget.repository";
import { investmentRepository } from "@backend/repositories/investment.repository";
import { loanRepository } from "@backend/repositories/loan.repository";
import { transactionRepository } from "@backend/repositories/transaction.repository";
import type { MonthlyReportDataset } from "@shared/types";

export const reportService = {
  async getMonthlyDataset(requestedMonthKey?: string): Promise<MonthlyReportDataset> {
    const monthKey =
      requestedMonthKey && /^\d{4}-\d{2}$/.test(requestedMonthKey)
        ? requestedMonthKey
        : getCurrentMonthKey();

    const referenceDate = getMonthReferenceDate(monthKey);

    const [
      targets,
      accounts,
      categories,
      transactions,
      investments,
      loans,
    ] = await Promise.all([
      budgetRepository.getProfileTargets(),
      accountRepository.listActive(),
      budgetRepository.listCategories(),
      transactionRepository.listByMonth(monthKey),
      investmentRepository.list(),
      loanRepository.list(),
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
  },
};
