import { DEFAULT_BUDGET_NUMBERS } from "@shared/constants/finance.constants";
import type {
  BudgetCategory,
  BurnRateHealthStatus,
  BurnRateMetrics,
  CategoryProgressItem,
  ZeroBasedSummary,
} from "@shared/types";
import {
  addCurrency,
  clamp,
  roundCurrency,
  subtractCurrency,
  sumCurrency,
} from "@shared/utils/math";

export interface ExpenseSliceForBudget {
  categoryId: string | null;
  amount: number;
  transactionType: string;
}

export interface MonthDayMetrics {
  year: number;
  month: number;
  totalDaysInMonth: number;
  currentDayOfMonth: number;
  remainingDaysInMonth: number;
}

export function getMonthDayMetrics(referenceDate: Date): MonthDayMetrics {
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth();
  const totalDaysInMonth = new Date(year, month + 1, 0).getDate();
  const currentDayOfMonth = clamp(referenceDate.getDate(), 1, totalDaysInMonth);
  const remainingDaysInMonth = Math.max(
    1,
    totalDaysInMonth - currentDayOfMonth + 1
  );

  return {
    year,
    month,
    totalDaysInMonth,
    currentDayOfMonth,
    remainingDaysInMonth,
  };
}

export function computeZeroBasedSummary(params: {
  monthlyIncome?: number;
  categories: readonly BudgetCategory[];
  transactions: readonly ExpenseSliceForBudget[];
  investmentTarget?: number;
  frozenTarget?: number;
  activeMonthlyBankInstallments?: number;
}): ZeroBasedSummary {
  const monthlyIncome = roundCurrency(
    params.monthlyIncome ?? DEFAULT_BUDGET_NUMBERS.monthlyIncome
  );

  const fixedCategoriesBudget = sumCurrency(
    params.categories
      .filter((cat) => cat.bucketType === "FIXED")
      .map((cat) => cat.monthlyBudget)
  );

  const frozenCategoriesBudget = sumCurrency(
    params.categories
      .filter((cat) => cat.bucketType === "FROZEN")
      .map((cat) => cat.monthlyBudget)
  );

  const investmentCategoriesBudget = sumCurrency(
    params.categories
      .filter((cat) => cat.bucketType === "INVESTMENT")
      .map((cat) => cat.monthlyBudget)
  );

  const fixedBudget =
    fixedCategoriesBudget > 0
      ? fixedCategoriesBudget
      : addCurrency(
          DEFAULT_BUDGET_NUMBERS.utilitiesFixed,
          DEFAULT_BUDGET_NUMBERS.subscriptionsFixed
        );

  const frozenBudget =
    frozenCategoriesBudget > 0
      ? frozenCategoriesBudget
      : roundCurrency(
          params.frozenTarget ?? DEFAULT_BUDGET_NUMBERS.frozenFamily
        );

  const investmentAllocation =
    investmentCategoriesBudget > 0
      ? investmentCategoriesBudget
      : roundCurrency(
          params.investmentTarget ?? DEFAULT_BUDGET_NUMBERS.investmentAllocation
        );

  const committedOutflows = addCurrency(fixedBudget, frozenBudget);
  const bankInstallments = roundCurrency(
    Math.max(0, params.activeMonthlyBankInstallments ?? 0)
  );
  const operableBudgetBase = Math.max(
    0,
    subtractCurrency(
      monthlyIncome,
      addCurrency(
        addCurrency(committedOutflows, investmentAllocation),
        bankInstallments
      )
    )
  );

  const categoryMap = new Map<string, BudgetCategory>();
  params.categories.forEach((cat) => categoryMap.set(cat.id, cat));

  const operableSpent = sumCurrency(
    params.transactions
      .filter((tx) => {
        if (tx.transactionType !== "EXPENSE") {
          return false;
        }
        if (!tx.categoryId) {
          return true;
        }
        const category = categoryMap.get(tx.categoryId);
        if (!category) {
          return true;
        }
        return (
          category.bucketType === "ESSENTIAL" ||
          category.bucketType === "LIFESTYLE"
        );
      })
      .map((tx) => tx.amount)
  );

  const remainingOperableBalance = subtractCurrency(
    operableBudgetBase,
    operableSpent
  );

  return {
    monthlyIncome,
    committedOutflows,
    investmentAllocation,
    operableBudgetBase,
    operableSpent,
    remainingOperableBalance,
  };
}

export function resolveBurnRateHealth(
  remainingOperableBalance: number,
  paceRatio: number
): { status: BurnRateHealthStatus; label: string } {
  if (remainingOperableBalance <= 0) {
    return {
      status: "OVER_BUDGET",
      label: "Presupuesto excedido",
    };
  }
  if (paceRatio <= 0.95) {
    return {
      status: "UNDER_PACE",
      label: "Ritmo saludable (con colchón)",
    };
  }
  if (paceRatio <= 1.1) {
    return {
      status: "ON_TRACK",
      label: "Ritmo equilibrado",
    };
  }
  return {
    status: "FAST_BURN",
    label: "Consumo acelerado",
  };
}

export function computeDailyBurnRate(params: {
  operableBudgetBase: number;
  operableSpent: number;
  referenceDate: Date;
}): BurnRateMetrics {
  const { totalDaysInMonth, currentDayOfMonth, remainingDaysInMonth } =
    getMonthDayMetrics(params.referenceDate);

  const operableBudgetBase = roundCurrency(
    Math.max(0, params.operableBudgetBase)
  );
  const operableSpent = roundCurrency(Math.max(0, params.operableSpent));
  const remainingOperableBalance = subtractCurrency(
    operableBudgetBase,
    operableSpent
  );

  const baselineDailyLimit = roundCurrency(
    operableBudgetBase / totalDaysInMonth
  );
  const dailySafeLimit =
    remainingOperableBalance <= 0
      ? 0
      : roundCurrency(remainingOperableBalance / remainingDaysInMonth);

  const monthElapsedPercent = roundCurrency(
    (currentDayOfMonth / totalDaysInMonth) * 100
  );
  const budgetSpentPercent =
    operableBudgetBase > 0
      ? roundCurrency((operableSpent / operableBudgetBase) * 100)
      : 0;

  const paceRatio =
    monthElapsedPercent > 0
      ? roundCurrency(budgetSpentPercent / monthElapsedPercent)
      : 0;

  const health = resolveBurnRateHealth(remainingOperableBalance, paceRatio);

  return {
    totalDaysInMonth,
    currentDayOfMonth,
    remainingDaysInMonth,
    operableBudgetBase,
    operableSpent,
    remainingOperableBalance,
    baselineDailyLimit,
    dailySafeLimit,
    monthElapsedPercent,
    budgetSpentPercent,
    paceRatio,
    healthStatus: health.status,
    healthLabel: health.label,
  };
}

export function computeCategoryProgress(
  categories: readonly BudgetCategory[],
  transactions: readonly ExpenseSliceForBudget[]
): CategoryProgressItem[] {
  const spentByCategory = new Map<string, number>();

  transactions.forEach((tx) => {
    if (tx.transactionType !== "EXPENSE" || !tx.categoryId) {
      return;
    }
    const prev = spentByCategory.get(tx.categoryId) ?? 0;
    spentByCategory.set(tx.categoryId, addCurrency(prev, tx.amount));
  });

  return categories
    .filter(
      (cat) =>
        cat.bucketType === "ESSENTIAL" ||
        cat.bucketType === "LIFESTYLE" ||
        cat.bucketType === "FIXED"
    )
    .map((category) => {
      const spent = spentByCategory.get(category.id) ?? 0;
      const remaining = subtractCurrency(category.monthlyBudget, spent);
      const percentUsed =
        category.monthlyBudget > 0
          ? roundCurrency(clamp((spent / category.monthlyBudget) * 100, 0, 999))
          : 0;
      return {
        category,
        spent,
        remaining,
        percentUsed,
        isOverBudget:
          spent > category.monthlyBudget && category.monthlyBudget > 0,
      };
    });
}
