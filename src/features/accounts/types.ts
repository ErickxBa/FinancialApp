import { z } from "zod";

export const ACCOUNT_TYPE_VALUES = [
  "CHECKING",
  "CASH",
  "DIGITAL_WALLET",
  "FROZEN_SAVINGS",
  "INVESTMENT_VAULT",
] as const;

export type AccountType = (typeof ACCOUNT_TYPE_VALUES)[number];

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  CHECKING: "Cuenta bancaria",
  CASH: "Efectivo",
  DIGITAL_WALLET: "Billetera digital",
  FROZEN_SAVINGS: "Ahorro congelado",
  INVESTMENT_VAULT: "Bóveda de inversión",
};

export interface InstitutionPreset {
  label: string;
  defaultType: AccountType;
  defaultFee: number;
}

export const INSTITUTION_PRESETS: readonly InstitutionPreset[] = [
  { label: "Banco Pichincha", defaultType: "CHECKING", defaultFee: 0.41 },
  { label: "Banco Bolivariano", defaultType: "CHECKING", defaultFee: 0.41 },
  { label: "Deuna!", defaultType: "DIGITAL_WALLET", defaultFee: 0 },
  { label: "Efectivo", defaultType: "CASH", defaultFee: 0 },
];

export const DEFAULT_INTERBANK_FEE = 0.41;

export const accountFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "El nombre de la cuenta debe tener al menos 2 caracteres.")
    .max(60, "El nombre no debe superar 60 caracteres."),
  accountType: z.enum(ACCOUNT_TYPE_VALUES),
  institution: z
    .string()
    .trim()
    .min(2, "La institución o medio es obligatoria.")
    .max(60, "La institución no debe superar 60 caracteres."),
  balance: z.coerce
    .number({ invalid_type_error: "Ingresa un saldo numérico válido." })
    .finite("El saldo debe ser un número válido."),
  interbankFee: z.coerce
    .number({ invalid_type_error: "Ingresa una comisión válida." })
    .min(0, "La comisión interbancaria no puede ser negativa.")
    .max(50, "La comisión interbancaria es demasiado alta."),
});

export const transferFormSchema = z
  .object({
    sourceAccountId: z.string().min(1, "Selecciona la cuenta de origen."),
    targetAccountId: z.string().min(1, "Selecciona la cuenta de destino."),
    amount: z.coerce
      .number({ invalid_type_error: "Ingresa un monto válido." })
      .positive("El monto debe ser mayor a $0.00."),
    description: z
      .string()
      .trim()
      .max(120, "La descripción no debe superar 120 caracteres.")
      .optional()
      .default(""),
    notes: z
      .string()
      .trim()
      .max(300, "Las notas no deben superar 300 caracteres.")
      .optional()
      .default(""),
  })
  .refine((data) => data.sourceAccountId !== data.targetAccountId, {
    message: "La cuenta de origen y destino deben ser diferentes.",
    path: ["targetAccountId"],
  });

export const reconcileFormSchema = z.object({
  accountId: z.string().min(1, "Selecciona una cuenta."),
  realBalance: z.coerce
    .number({ invalid_type_error: "Ingresa el saldo real numérico." })
    .finite("El saldo real debe ser un número válido."),
  notes: z
    .string()
    .trim()
    .max(300, "Las notas no deben superar 300 caracteres.")
    .optional()
    .default(""),
});

export const accountRowSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  name: z.string(),
  account_type: z.enum(ACCOUNT_TYPE_VALUES),
  institution: z.string(),
  balance: z.coerce.number(),
  interbank_fee: z.coerce.number(),
  is_archived: z.boolean(),
  created_at: z.string(),
  updated_at: z.string(),
});

export const transferRpcResultSchema = z.object({
  transaction_id: z.string(),
  source_account_id: z.string(),
  target_account_id: z.string(),
  amount: z.coerce.number(),
  fee_amount: z.coerce.number(),
  total_debited: z.coerce.number(),
  source_new_balance: z.coerce.number(),
  target_new_balance: z.coerce.number(),
});

export const reconcileRpcResultSchema = z.object({
  reconciled: z.boolean(),
  account_id: z.string(),
  previous_balance: z.coerce.number(),
  new_balance: z.coerce.number(),
  delta: z.coerce.number(),
  transaction_id: z.string().nullable(),
});

export const accountActivityRowSchema = z.object({
  id: z.string(),
  account_id: z.string(),
  target_account_id: z.string().nullable(),
  transaction_type: z.string(),
  amount: z.coerce.number(),
  fee_amount: z.coerce.number(),
  description: z.string(),
  notes: z.string().nullable(),
  occurred_at: z.string(),
});

export type AccountFormInput = z.infer<typeof accountFormSchema>;
export type TransferFormInput = z.infer<typeof transferFormSchema>;
export type ReconcileFormInput = z.infer<typeof reconcileFormSchema>;

export interface Account {
  id: string;
  userId: string;
  name: string;
  accountType: AccountType;
  institution: string;
  balance: number;
  interbankFee: number;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TransferBreakdown {
  amount: number;
  feeAmount: number;
  totalDebited: number;
  isInterbankFeeApplied: boolean;
}

export interface ReconciliationCalculation {
  previousBalance: number;
  realBalance: number;
  delta: number;
  hasDifference: boolean;
}

export interface AccountActivityItem {
  id: string;
  accountId: string;
  targetAccountId: string | null;
  transactionType: string;
  amount: number;
  feeAmount: number;
  description: string;
  notes: string | null;
  occurredAt: string;
}

export interface TransferExecutionResult {
  transactionId: string;
  sourceAccountId: string;
  targetAccountId: string;
  amount: number;
  feeAmount: number;
  totalDebited: number;
  sourceNewBalance: number;
  targetNewBalance: number;
}

export interface ReconciliationExecutionResult {
  reconciled: boolean;
  accountId: string;
  previousBalance: number;
  newBalance: number;
  delta: number;
  transactionId: string | null;
}
