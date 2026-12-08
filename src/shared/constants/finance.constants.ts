export const MONTHLY_INCOME = 675;
export const UTILITIES_BUDGET = 60;
export const SUBSCRIPTIONS_BUDGET = 15;
export const FROZEN_FAMILY_BUDGET = 10;
export const FLEXIBLE_SAVINGS_MONTHLY = 100;
export const CAPITAL_INVESTMENT_MONTHLY = 100;
export const INVESTMENT_MONTHLY_TARGET =
  FLEXIBLE_SAVINGS_MONTHLY + CAPITAL_INVESTMENT_MONTHLY;
export const EMERGENCY_LIQUID_MONTHLY = 80;
export const GROWTH_ASSETS_MONTHLY = 120;
export const ESSENTIALS_BUDGET = 265;
export const LIFESTYLE_BUDGET = 125;

export const DTI_SAFE_RATIO = 0.25;
export const DTI_WARNING_RATIO = 0.3;

export const INTERBANK_FEE = 0.41;
export const PRIVACY_AUTOLOCK_MS = 45_000;
export const UNDO_TOAST_MS = 5_000;

export const DEFAULT_BUDGET_NUMBERS = {
  monthlyIncome: MONTHLY_INCOME,
  utilitiesFixed: UTILITIES_BUDGET,
  subscriptionsFixed: SUBSCRIPTIONS_BUDGET,
  frozenFamily: FROZEN_FAMILY_BUDGET,
  flexibleSavings: FLEXIBLE_SAVINGS_MONTHLY,
  capitalInvestment: CAPITAL_INVESTMENT_MONTHLY,
  investmentAllocation: INVESTMENT_MONTHLY_TARGET,
  essentialsBudget: ESSENTIALS_BUDGET,
  lifestyleBudget: LIFESTYLE_BUDGET,
} as const;

export const INVESTMENT_MONTHLY_SPLIT = {
  totalMonthlyTarget: INVESTMENT_MONTHLY_TARGET,
  flexibleSavingsMonthly: FLEXIBLE_SAVINGS_MONTHLY,
  capitalInvestmentMonthly: CAPITAL_INVESTMENT_MONTHLY,
  emergencyLiquidMonthly: EMERGENCY_LIQUID_MONTHLY,
  growthAssetsMonthly: GROWTH_ASSETS_MONTHLY,
  frozenFamilyMonthly: FROZEN_FAMILY_BUDGET,
} as const;
