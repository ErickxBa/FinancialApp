import {
  computeDailyBurnRate,
  computeZeroBasedSummary,
} from "@backend/domain/burn-rate.engine";
import { buildDefaultPreviewCategories } from "@frontend/lib/preview-defaults";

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
      referenceDate: new Date(2026, 10, 1),
    });

    expect(metrics.totalDaysInMonth).toBe(30);
    expect(metrics.remainingDaysInMonth).toBe(30);
    expect(metrics.baselineDailyLimit).toBe(13);
    expect(metrics.dailySafeLimit).toBe(13);
    expect(metrics.healthStatus).toBe("UNDER_PACE");
  });

  it("increases dailySafeLimit when user stays under budget (buffer)", () => {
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
