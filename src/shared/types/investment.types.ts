export const INSTRUMENT_TYPE_VALUES = [
  "FIXED_TERM",
  "HIGH_YIELD_SAVINGS",
  "INDEX_ETF",
  "EMERGENCY_LIQUID",
  "CUSTOM",
] as const;

export type InstrumentType = (typeof INSTRUMENT_TYPE_VALUES)[number];

export const INSTRUMENT_TYPE_LABELS: Record<InstrumentType, string> = {
  FIXED_TERM: "Póliza / Depósito a Plazo Fijo",
  HIGH_YIELD_SAVINGS: "Cuenta Remunerada",
  INDEX_ETF: "ETF Indexado",
  EMERGENCY_LIQUID: "Fondo de Emergencia Líquido",
  CUSTOM: "Instrumento Personalizado",
};

export const INVESTMENT_CATEGORY_VALUES = [
  "FIXED_TERM_DEPOSIT",
  "PROJECT_INVESTMENT",
  "CREDIT_COLLATERAL",
] as const;

export type InvestmentCategory = (typeof INVESTMENT_CATEGORY_VALUES)[number];

export const INVESTMENT_CATEGORY_LABELS: Record<InvestmentCategory, string> = {
  FIXED_TERM_DEPOSIT: "Inversión / Póliza tradicional",
  PROJECT_INVESTMENT: "Proyecto / Negocio (ROI)",
  CREDIT_COLLATERAL: "Garantía historial crediticio",
};

export const INVESTMENT_STATUS_VALUES = ["ACTIVE", "MATURED", "CLOSED"] as const;

export type InvestmentStatus = (typeof INVESTMENT_STATUS_VALUES)[number];

export const INVESTMENT_STATUS_LABELS: Record<InvestmentStatus, string> = {
  ACTIVE: "Activo",
  MATURED: "Vencido",
  CLOSED: "Cerrado",
};

export interface InvestmentFormInput {
  name: string;
  instrumentType: InstrumentType;
  investmentCategory?: InvestmentCategory;
  accountId: string | null;
  principalInvested: number;
  annualYieldRate: number;
  profitEarned?: number;
  creditLimitGranted?: number | null;
  isCollateralLocked?: boolean;
  startDate: string;
  maturityDate: string | null;
  status: InvestmentStatus;
  notes: string;
}

export interface InvestmentInstrument {
  id: string;
  userId: string;
  accountId: string | null;
  name: string;
  instrumentType: InstrumentType;
  investmentCategory?: InvestmentCategory;
  principalInvested: number;
  annualYieldRate: number;
  profitEarned?: number;
  creditLimitGranted?: number | null;
  isCollateralLocked?: boolean;
  startDate: string;
  maturityDate: string | null;
  projectedReturn: number;
  status: InvestmentStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CompoundYearlyPoint {
  year: number;
  totalBalance: number;
  totalContributed: number;
  interestEarned: number;
}

export interface CompoundProjectionResult {
  years: number;
  initialPrincipal: number;
  monthlyContribution: number;
  annualRatePercent: number;
  finalBalance: number;
  totalContributed: number;
  totalInterestEarned: number;
  yearlyBreakdown: CompoundYearlyPoint[];
}

export interface NetWorthSeparation {
  operableLiquidity: number;
  frozenSavings: number;
  investedVaultAccounts: number;
  activePortfolioPrincipal: number;
  activePortfolioProjectedReturn: number;
  totalInvestedWealth: number;
  totalNetWorth: number;
}
