import { INTERBANK_FEE } from "@shared/constants/finance.constants";

export const ACCOUNT_TYPE_VALUES = [
  "CHECKING",
  "CASH",
  "DIGITAL_WALLET",
  "FLEXIBLE_SAVINGS",
  "FROZEN_SAVINGS",
  "INVESTMENT_VAULT",
] as const;

export type AccountType = (typeof ACCOUNT_TYPE_VALUES)[number];

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  CHECKING: "Cuenta bancaria",
  CASH: "Efectivo",
  DIGITAL_WALLET: "Billetera digital",
  FLEXIBLE_SAVINGS: "Ahorro flexible",
  FROZEN_SAVINGS: "Ahorro congelado",
  INVESTMENT_VAULT: "Bóveda de inversión",
};

export interface InstitutionPreset {
  label: string;
  defaultType: AccountType;
  defaultFee: number;
}

export const INSTITUTION_PRESETS: readonly InstitutionPreset[] = [
  { label: "Banco Pichincha", defaultType: "CHECKING", defaultFee: INTERBANK_FEE },
  { label: "Banco Bolivariano", defaultType: "CHECKING", defaultFee: INTERBANK_FEE },
  { label: "Deuna!", defaultType: "DIGITAL_WALLET", defaultFee: 0 },
  { label: "Efectivo", defaultType: "CASH", defaultFee: 0 },
];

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

export interface AccountFormInput {
  name: string;
  accountType: AccountType;
  institution: string;
  balance: number;
  interbankFee: number;
}

export interface TransferFormInput {
  sourceAccountId: string;
  targetAccountId: string;
  amount: number;
  description: string;
  notes: string;
}

export interface ReconcileFormInput {
  accountId: string;
  realBalance: number;
  notes: string;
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
