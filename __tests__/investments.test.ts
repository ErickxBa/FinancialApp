import type { Account } from "@/features/accounts/types";
import type { InvestmentInstrument } from "@/features/investments/types";
import {
  calculateProjectedReturn,
  computeStandardHorizonProjections,
  separateNetWorthBuckets,
  simulateCompoundInterest,
} from "@/features/investments/utils/investmentMath";

function makeAccount(overrides: Partial<Account>): Account {
  return {
    id: "acc-1",
    userId: "user-1",
    name: "Cuenta",
    accountType: "CHECKING",
    institution: "Banco Pichincha",
    balance: 0,
    interbankFee: 0.41,
    isArchived: false,
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
    ...overrides,
  };
}

function makeInvestment(
  overrides: Partial<InvestmentInstrument>
): InvestmentInstrument {
  return {
    id: "inv-1",
    userId: "user-1",
    accountId: null,
    name: "Póliza",
    instrumentType: "FIXED_TERM",
    principalInvested: 120,
    annualYieldRate: 8,
    startDate: "2026-01-01",
    maturityDate: "2027-01-01",
    projectedReturn: 9.96,
    status: "ACTIVE",
    notes: null,
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("Compound interest simulator and investment return projections", () => {
  it("calculates projected return for fixed-term and open-ended instruments", () => {
    const oneYear = calculateProjectedReturn(1000, 12, "2026-01-01", "2027-01-01");
    // (1 + 0.01)^12 - 1 = 0.126825 -> $126.83
    expect(oneYear).toBe(126.83);

    const openEnded = calculateProjectedReturn(120, 8, "2026-01-01", null);
    expect(openEnded).toBe(9.96);

    const zeroYield = calculateProjectedReturn(500, 0, "2026-01-01", null);
    expect(zeroYield).toBe(0);
  });

  it("simulates monthly compounding with $200/month over 1, 3, and 5 years", () => {
    const horizons = computeStandardHorizonProjections({
      initialPrincipal: 200,
      monthlyContribution: 200,
      annualRatePercent: 8,
    });

    expect(horizons.oneYear.totalContributed).toBe(2600);
    expect(horizons.oneYear.totalInterestEarned).toBeGreaterThan(100);
    expect(horizons.oneYear.finalBalance).toBe(
      Number(
        (
          horizons.oneYear.totalContributed +
          horizons.oneYear.totalInterestEarned
        ).toFixed(2)
      )
    );

    expect(horizons.threeYears.totalContributed).toBe(7400);
    expect(horizons.threeYears.finalBalance).toBeGreaterThan(
      horizons.oneYear.finalBalance
    );

    expect(horizons.fiveYears.totalContributed).toBe(12200);
    expect(horizons.fiveYears.totalInterestEarned).toBeGreaterThan(
      horizons.threeYears.totalInterestEarned
    );
    expect(horizons.fiveYears.yearlyBreakdown).toHaveLength(5);
  });

  it("handles 0% yield as linear savings accumulation", () => {
    const frozenSim = simulateCompoundInterest({
      initialPrincipal: 0,
      monthlyContribution: 10,
      annualRatePercent: 0,
      years: 1,
    });

    expect(frozenSim.totalContributed).toBe(120);
    expect(frozenSim.totalInterestEarned).toBe(0);
    expect(frozenSim.finalBalance).toBe(120);
  });
});

describe("Net worth separation: Operable vs. Frozen vs. Invested", () => {
  it("isolates frozen family savings and invested assets from operable liquidity", () => {
    const accounts: Account[] = [
      makeAccount({ id: "a1", accountType: "CHECKING", balance: 265 }),
      makeAccount({ id: "a2", accountType: "DIGITAL_WALLET", balance: 75 }),
      makeAccount({ id: "a3", accountType: "CASH", balance: 50 }),
      makeAccount({ id: "a4", accountType: "FROZEN_SAVINGS", balance: 10 }),
      makeAccount({ id: "a5", accountType: "INVESTMENT_VAULT", balance: 200 }),
      makeAccount({
        id: "a6",
        accountType: "FROZEN_SAVINGS",
        balance: 500,
        isArchived: true,
      }),
    ];

    const investments: InvestmentInstrument[] = [
      makeInvestment({
        id: "i1",
        instrumentType: "EMERGENCY_LIQUID",
        principalInvested: 80,
        projectedReturn: 3.67,
        status: "ACTIVE",
      }),
      makeInvestment({
        id: "i2",
        instrumentType: "FIXED_TERM",
        principalInvested: 120,
        projectedReturn: 9.96,
        status: "ACTIVE",
      }),
      makeInvestment({
        id: "i3",
        instrumentType: "CUSTOM",
        principalInvested: 999,
        projectedReturn: 50,
        status: "CLOSED",
      }),
    ];

    const buckets = separateNetWorthBuckets(accounts, investments);

    expect(buckets).toEqual({
      operableLiquidity: 390,
      frozenSavings: 10,
      investedVaultAccounts: 200,
      activePortfolioPrincipal: 200,
      activePortfolioProjectedReturn: 13.63,
      totalInvestedWealth: 200,
      totalNetWorth: 600,
    });
  });
});
