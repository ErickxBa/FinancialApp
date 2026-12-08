import { z } from "zod";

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

export const INVESTMENT_STATUS_VALUES = ["ACTIVE", "MATURED", "CLOSED"] as const;

export type InvestmentStatus = (typeof INVESTMENT_STATUS_VALUES)[number];

export const INVESTMENT_STATUS_LABELS: Record<InvestmentStatus, string> = {
  ACTIVE: "Activo",
  MATURED: "Vencido",
  CLOSED: "Cerrado",
};

export const INVESTMENT_MONTHLY_SPLIT = {
  totalMonthlyTarget: 200,
  emergencyLiquidMonthly: 80,
  growthAssetsMonthly: 120,
  frozenFamilyMonthly: 10,
} as const;

export const investmentFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "El nombre del instrumento debe tener al menos 2 caracteres.")
      .max(80, "El nombre no debe superar 80 caracteres."),
    instrumentType: z.enum(INSTRUMENT_TYPE_VALUES),
    accountId: z.string().nullable().optional().default(null),
    principalInvested: z.coerce
      .number({ invalid_type_error: "Ingresa un capital numérico válido." })
      .min(0, "El capital invertido no puede ser negativo.")
      .max(99999999, "El capital supera el límite permitido."),
    annualYieldRate: z.coerce
      .number({ invalid_type_error: "Ingresa una tasa anual válida." })
      .min(0, "La tasa anual no puede ser negativa.")
      .max(99.99, "La tasa anual debe ser menor a 100%."),
    startDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "La fecha de inicio es obligatoria."),
    maturityDate: z
      .string()
      .trim()
      .optional()
      .transform((val) => (val && val.length > 0 ? val : null))
      .refine(
        (val) => val === null || /^\d{4}-\d{2}-\d{2}$/.test(val),
        "Formato de fecha de vencimiento inválido."
      ),
    status: z.enum(INVESTMENT_STATUS_VALUES).default("ACTIVE"),
    notes: z
      .string()
      .trim()
      .max(300, "Las notas no deben superar 300 caracteres.")
      .optional()
      .default(""),
  })
  .refine(
    (data) =>
      data.maturityDate === null || data.maturityDate >= data.startDate,
    {
      message:
        "La fecha de vencimiento debe ser igual o posterior a la fecha de inicio.",
      path: ["maturityDate"],
    }
  );

export const investmentRowSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  account_id: z.string().nullable(),
  name: z.string(),
  instrument_type: z.enum(INSTRUMENT_TYPE_VALUES),
  principal_invested: z.coerce.number(),
  annual_yield_rate: z.coerce.number(),
  start_date: z.string(),
  maturity_date: z.string().nullable(),
  projected_return: z.coerce.number(),
  status: z.enum(INVESTMENT_STATUS_VALUES),
  notes: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type InvestmentFormInput = z.infer<typeof investmentFormSchema>;

export interface InvestmentInstrument {
  id: string;
  userId: string;
  accountId: string | null;
  name: string;
  instrumentType: InstrumentType;
  principalInvested: number;
  annualYieldRate: number;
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
