import { z } from "zod";

export const BUCKET_TYPE_VALUES = [
  "INCOME",
  "FIXED",
  "ESSENTIAL",
  "LIFESTYLE",
  "INVESTMENT",
  "FROZEN",
  "ADJUSTMENT",
] as const;

export type BucketType = (typeof BUCKET_TYPE_VALUES)[number];

export const BUCKET_TYPE_LABELS: Record<BucketType, string> = {
  INCOME: "Ingresos",
  FIXED: "Compromisos fijos",
  ESSENTIAL: "Esenciales",
  LIFESTYLE: "Estilo de vida",
  INVESTMENT: "Inversión y crecimiento",
  FROZEN: "Ahorro congelado",
  ADJUSTMENT: "Ajustes",
};

export const DEFAULT_BUDGET_NUMBERS = {
  monthlyIncome: 675,
  utilitiesFixed: 60,
  subscriptionsFixed: 15,
  frozenFamily: 10,
  investmentAllocation: 200,
  essentialsBudget: 265,
  lifestyleBudget: 125,
} as const;

export const profileBudgetRowSchema = z.object({
  monthly_income: z.coerce.number(),
  monthly_investment_target: z.coerce.number(),
  monthly_frozen_target: z.coerce.number(),
});

export const categoryRowSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  name: z.string(),
  bucket_type: z.enum(BUCKET_TYPE_VALUES),
  monthly_budget: z.coerce.number(),
  icon: z.string(),
  color: z.string(),
  is_system: z.boolean(),
});

export interface BudgetCategory {
  id: string;
  userId: string;
  name: string;
  bucketType: BucketType;
  monthlyBudget: number;
  icon: string;
  color: string;
  isSystem: boolean;
}

export interface MonthlyProfileTargets {
  monthlyIncome: number;
  monthlyInvestmentTarget: number;
  monthlyFrozenTarget: number;
}

export type BurnRateHealthStatus =
  | "UNDER_PACE"
  | "ON_TRACK"
  | "FAST_BURN"
  | "OVER_BUDGET";

export interface BurnRateMetrics {
  totalDaysInMonth: number;
  currentDayOfMonth: number;
  remainingDaysInMonth: number;
  operableBudgetBase: number;
  operableSpent: number;
  remainingOperableBalance: number;
  baselineDailyLimit: number;
  dailySafeLimit: number;
  monthElapsedPercent: number;
  budgetSpentPercent: number;
  paceRatio: number;
  healthStatus: BurnRateHealthStatus;
  healthLabel: string;
}

export interface ZeroBasedSummary {
  monthlyIncome: number;
  committedOutflows: number;
  investmentAllocation: number;
  operableBudgetBase: number;
  operableSpent: number;
  remainingOperableBalance: number;
}

export interface CategoryProgressItem {
  category: BudgetCategory;
  spent: number;
  remaining: number;
  percentUsed: number;
  isOverBudget: boolean;
}
