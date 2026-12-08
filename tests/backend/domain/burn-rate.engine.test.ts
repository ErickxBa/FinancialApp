import {
  computeDailyBurnRate,
  computeZeroBasedSummary,
} from "@backend/domain/burn-rate.engine";
import { buildDefaultPreviewCategories } from "@frontend/lib/preview-defaults";

describe("Burn rate integration with active bank loan installments", () => {
  it("deducts activeMonthlyBankInstallments from $390 operable liquidity", () => {
    const categories = buildDefaultPreviewCategories("u1");

    const summary = computeZeroBasedSummary({
      monthlyIncome: 675,
      categories,
      transactions: [],
      activeMonthlyBankInstallments: 90,
    });

    expect(summary.committedOutflows).toBe(85);
    expect(summary.investmentAllocation).toBe(200);
    expect(summary.operableBudgetBase).toBe(300);
    expect(summary.remainingOperableBalance).toBe(300);

    const burnRate = computeDailyBurnRate({
      operableBudgetBase: summary.operableBudgetBase,
      operableSpent: 0,
      referenceDate: new Date(2026, 10, 1), // 30 days
    });

    expect(burnRate.dailySafeLimit).toBe(10);
  });
});
