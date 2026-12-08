import { buildDefaultPreviewCategories } from "@/features/budget/services/budgetService";
import {
  computeDailyBurnRate,
  computeZeroBasedSummary,
} from "@/features/budget/utils/burnRateMath";
import {
  applyExpenseToState,
  isUndoWindowActive,
  revertExpenseFromState,
} from "@/features/transactions/utils/undoLogic";
import type { Account } from "@/features/accounts/types";
import type { ExpenseTransaction } from "@/features/transactions/types";

describe("Zero-based budget allocation engine", () => {
  it("computes $390 operable liquidity from $675 income and $285 non-negotiable allocations", () => {
    const categories = buildDefaultPreviewCategories("user-1");
    const essential = categories.find((c) => c.bucketType === "ESSENTIAL")!;
    const fixed = categories.find((c) => c.bucketType === "FIXED")!;

    const summary = computeZeroBasedSummary({
      monthlyIncome: 675,
      categories,
      transactions: [
        { categoryId: essential.id, amount: 25.5, transactionType: "EXPENSE" },
        { categoryId: fixed.id, amount: 60, transactionType: "EXPENSE" },
      ],
    });

    expect(summary).toEqual({
      monthlyIncome: 675,
      committedOutflows: 85,
      investmentAllocation: 200,
      operableBudgetBase: 390,
      operableSpent: 25.5,
      remainingOperableBalance: 364.5,
    });
  });
});

describe("Dynamic daily burn rate recalculation", () => {
  it("starts at $13.00/day on day 1 of a 30-day month with $390 operable budget", () => {
    const metrics = computeDailyBurnRate({
      operableBudgetBase: 390,
      operableSpent: 0,
      referenceDate: new Date(2026, 10, 1), // November 1, 2026 (30 days)
    });

    expect(metrics.totalDaysInMonth).toBe(30);
    expect(metrics.remainingDaysInMonth).toBe(30);
    expect(metrics.baselineDailyLimit).toBe(13);
    expect(metrics.dailySafeLimit).toBe(13);
    expect(metrics.healthStatus).toBe("UNDER_PACE");
  });

  it("increases dailySafeLimit when user stays under budget (buffer)", () => {
    // November 16 -> 15 remaining days (16..30), $90 spent -> $300 remaining -> $20.00/day
    const metrics = computeDailyBurnRate({
      operableBudgetBase: 390,
      operableSpent: 90,
      referenceDate: new Date(2026, 10, 16),
    });

    expect(metrics.remainingDaysInMonth).toBe(15);
    expect(metrics.remainingOperableBalance).toBe(300);
    expect(metrics.dailySafeLimit).toBe(20);
    expect(metrics.healthStatus).toBe("UNDER_PACE");
  });

  it("throttles dailySafeLimit when user overspends early in the month", () => {
    // November 15 -> 16 remaining days (15..30), $310 spent -> $80 remaining -> $5.00/day
    const metrics = computeDailyBurnRate({
      operableBudgetBase: 390,
      operableSpent: 310,
      referenceDate: new Date(2026, 10, 15),
    });

    expect(metrics.remainingDaysInMonth).toBe(16);
    expect(metrics.remainingOperableBalance).toBe(80);
    expect(metrics.dailySafeLimit).toBe(5);
    expect(metrics.healthStatus).toBe("FAST_BURN");
  });

  it("clamps dailySafeLimit to $0.00 and flags OVER_BUDGET when operable budget is exhausted", () => {
    const metrics = computeDailyBurnRate({
      operableBudgetBase: 390,
      operableSpent: 410,
      referenceDate: new Date(2026, 10, 20),
    });

    expect(metrics.remainingOperableBalance).toBe(-20);
    expect(metrics.dailySafeLimit).toBe(0);
    expect(metrics.healthStatus).toBe("OVER_BUDGET");
  });
});

describe("5-second Undo transaction reversion", () => {
  const sampleAccount: Account = {
    id: "acc-pichincha",
    userId: "user-1",
    name: "Cuenta Principal",
    accountType: "CHECKING",
    institution: "Banco Pichincha",
    balance: 265,
    interbankFee: 0.41,
    isArchived: false,
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
  };

  it("reverts a logged quick shortcut expense and restores exact account balance", () => {
    const metroExpense: ExpenseTransaction = {
      id: "tx-metro-1",
      userId: "user-1",
      accountId: sampleAccount.id,
      categoryId: "cat-essential",
      transactionType: "EXPENSE",
      amount: 0.45,
      feeAmount: 0,
      description: "Metro de Quito",
      notes: null,
      occurredAt: "2026-12-07T12:00:00.000Z",
    };

    const afterApply = applyExpenseToState([sampleAccount], [], metroExpense);
    expect(afterApply.accounts[0]?.balance).toBe(264.55);
    expect(afterApply.transactions).toHaveLength(1);

    const afterUndo = revertExpenseFromState(
      afterApply.accounts,
      afterApply.transactions,
      metroExpense.id
    );
    expect(afterUndo.revertedTransaction?.id).toBe(metroExpense.id);
    expect(afterUndo.accounts[0]?.balance).toBe(265);
    expect(afterUndo.transactions).toHaveLength(0);
  });

  it("enforces the 5-second (5000ms) Undo window strictly", () => {
    const createdAt = 1_000_000;
    expect(isUndoWindowActive(createdAt, createdAt)).toBe(true);
    expect(isUndoWindowActive(createdAt, createdAt + 4999)).toBe(true);
    expect(isUndoWindowActive(createdAt, createdAt + 5000)).toBe(false);
    expect(isUndoWindowActive(createdAt, createdAt + 6500)).toBe(false);
  });
});
