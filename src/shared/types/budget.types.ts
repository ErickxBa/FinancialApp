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

export interface ReminderFormInput {
  title: string;
  amount: number;
  dueDay: number;
  nextDueDate: string;
  categoryId: string | null;
  accountId: string | null;
  notes: string;
}

export interface RecurringReminder {
  id: string;
  userId: string;
  title: string;
  amount: number;
  dueDay: number;
  nextDueDate: string;
  categoryId: string | null;
  accountId: string | null;
  lastPaidMonth: string | null;
  isActive: boolean;
  notes: string | null;
}

export type ReminderCountdownStatus =
  | "OVERDUE"
  | "DUE_TODAY"
  | "DUE_SOON"
  | "UPCOMING";

export interface ReminderCountdown {
  daysRemaining: number;
  status: ReminderCountdownStatus;
  badgeLabel: string;
}

export interface PayReminderExecutionResult {
  reminderId: string;
  transactionId: string;
  accountId: string;
  newBalance: number;
  nextDueDate: string;
  lastPaidMonth: string;
  amount: number;
}
