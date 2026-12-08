import type { Account } from "@/features/accounts/types";
import type {
  CompoundProjectionResult,
  CompoundYearlyPoint,
  InvestmentInstrument,
  NetWorthSeparation,
} from "@/features/investments/types";
import { addCurrency, roundCurrency, subtractCurrency, sumCurrency } from "@/shared/utils/math";

export function calculateTermYears(
  startDateIso: string,
  maturityDateIso: string | null
): number {
  if (!maturityDateIso) {
    return 1;
  }
  const startMs = Date.parse(`${startDateIso}T00:00:00Z`);
  const endMs = Date.parse(`${maturityDateIso}T00:00:00Z`);
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
    return 0;
  }
  const diffDays = (endMs - startMs) / (1000 * 60 * 60 * 24);
  return diffDays / 365;
}

export function calculateProjectedReturn(
  principalInvested: number,
  annualRatePercent: number,
  startDateIso: string,
  maturityDateIso: string | null
): number {
  const principal = Math.max(0, principalInvested);
  const annualRate = Math.max(0, annualRatePercent) / 100;
  if (principal === 0 || annualRate === 0) {
    return 0;
  }

  const termYears = calculateTermYears(startDateIso, maturityDateIso);
  if (termYears <= 0) {
    return 0;
  }

  // Monthly compounding over the investment term (or 1 year if open-ended)
  const monthlyRate = annualRate / 12;
  const totalMonths = termYears * 12;
  const futureValue = principal * Math.pow(1 + monthlyRate, totalMonths);
  return roundCurrency(Math.max(0, futureValue - principal));
}

export function simulateCompoundInterest(params: {
  initialPrincipal: number;
  monthlyContribution: number;
  annualRatePercent: number;
  years: number;
}): CompoundProjectionResult {
  const initialPrincipal = roundCurrency(Math.max(0, params.initialPrincipal));
  const monthlyContribution = roundCurrency(
    Math.max(0, params.monthlyContribution)
  );
  const annualRatePercent = Math.max(0, params.annualRatePercent);
  const years = Math.max(1, Math.floor(params.years));

  const monthlyRate = annualRatePercent / 100 / 12;
  let runningBalance = initialPrincipal;
  let runningContributed = initialPrincipal;
  const yearlyBreakdown: CompoundYearlyPoint[] = [];

  for (let month = 1; month <= years * 12; month += 1) {
    runningBalance = (runningBalance + monthlyContribution) * (1 + monthlyRate);
    runningContributed += monthlyContribution;

    if (month % 12 === 0) {
      const year = month / 12;
      const totalBalance = roundCurrency(runningBalance);
      const totalContributed = roundCurrency(runningContributed);
      const interestEarned = Math.max(
        0,
        subtractCurrency(totalBalance, totalContributed)
      );
      yearlyBreakdown.push({
        year,
        totalBalance,
        totalContributed,
        interestEarned,
      });
    }
  }

  const finalPoint = yearlyBreakdown[yearlyBreakdown.length - 1];

  return {
    years,
    initialPrincipal,
    monthlyContribution,
    annualRatePercent: roundCurrency(annualRatePercent),
    finalBalance: finalPoint?.totalBalance ?? initialPrincipal,
    totalContributed: finalPoint?.totalContributed ?? initialPrincipal,
    totalInterestEarned: finalPoint?.interestEarned ?? 0,
    yearlyBreakdown,
  };
}

export function computeStandardHorizonProjections(params: {
  initialPrincipal: number;
  monthlyContribution: number;
  annualRatePercent: number;
}): {
  oneYear: CompoundProjectionResult;
  threeYears: CompoundProjectionResult;
  fiveYears: CompoundProjectionResult;
} {
  const fiveYears = simulateCompoundInterest({
    ...params,
    years: 5,
  });

  const point1 = fiveYears.yearlyBreakdown[0];
  const point3 = fiveYears.yearlyBreakdown[2];

  const oneYear: CompoundProjectionResult = {
    years: 1,
    initialPrincipal: fiveYears.initialPrincipal,
    monthlyContribution: fiveYears.monthlyContribution,
    annualRatePercent: fiveYears.annualRatePercent,
    finalBalance: point1?.totalBalance ?? fiveYears.initialPrincipal,
    totalContributed: point1?.totalContributed ?? fiveYears.initialPrincipal,
    totalInterestEarned: point1?.interestEarned ?? 0,
    yearlyBreakdown: fiveYears.yearlyBreakdown.slice(0, 1),
  };

  const threeYears: CompoundProjectionResult = {
    years: 3,
    initialPrincipal: fiveYears.initialPrincipal,
    monthlyContribution: fiveYears.monthlyContribution,
    annualRatePercent: fiveYears.annualRatePercent,
    finalBalance: point3?.totalBalance ?? fiveYears.initialPrincipal,
    totalContributed: point3?.totalContributed ?? fiveYears.initialPrincipal,
    totalInterestEarned: point3?.interestEarned ?? 0,
    yearlyBreakdown: fiveYears.yearlyBreakdown.slice(0, 3),
  };

  return { oneYear, threeYears, fiveYears };
}

export function separateNetWorthBuckets(
  accounts: readonly Account[],
  investments: readonly InvestmentInstrument[]
): NetWorthSeparation {
  const activeAccounts = accounts.filter((acc) => !acc.isArchived);

  const operableLiquidity = sumCurrency(
    activeAccounts
      .filter(
        (acc) =>
          acc.accountType === "CHECKING" ||
          acc.accountType === "CASH" ||
          acc.accountType === "DIGITAL_WALLET"
      )
      .map((acc) => acc.balance)
  );

  const frozenSavings = sumCurrency(
    activeAccounts
      .filter((acc) => acc.accountType === "FROZEN_SAVINGS")
      .map((acc) => acc.balance)
  );

  const investedVaultAccounts = sumCurrency(
    activeAccounts
      .filter((acc) => acc.accountType === "INVESTMENT_VAULT")
      .map((acc) => acc.balance)
  );

  const activeInvestments = investments.filter(
    (inv) => inv.status === "ACTIVE" || inv.status === "MATURED"
  );

  const activePortfolioPrincipal = sumCurrency(
    activeInvestments.map((inv) => inv.principalInvested)
  );

  const activePortfolioProjectedReturn = sumCurrency(
    activeInvestments.map((inv) => inv.projectedReturn)
  );

  const totalInvestedWealth = roundCurrency(
    Math.max(investedVaultAccounts, activePortfolioPrincipal)
  );

  const totalNetWorth = addCurrency(
    operableLiquidity,
    addCurrency(frozenSavings, totalInvestedWealth)
  );

  return {
    operableLiquidity,
    frozenSavings,
    investedVaultAccounts,
    activePortfolioPrincipal,
    activePortfolioProjectedReturn,
    totalInvestedWealth,
    totalNetWorth,
  };
}
