export const TRANSACTION_TYPE_VALUES = [
  "EXPENSE",
  "INCOME",
  "TRANSFER",
  "ADJUSTMENT",
  "INVESTMENT",
  "LOAN_DISBURSEMENT",
  "LOAN_REPAYMENT",
] as const;

export type TransactionType = (typeof TRANSACTION_TYPE_VALUES)[number];

export const SHORTCUT_ICON_VALUES = [
  "train",
  "coffee",
  "utensils",
  "shopping-bag",
  "bus",
  "zap",
  "heart-pulse",
  "tag",
] as const;

export type ShortcutIconName = (typeof SHORTCUT_ICON_VALUES)[number];

export const SHORTCUT_ICON_LABELS: Record<ShortcutIconName, string> = {
  train: "Metro / Tren",
  coffee: "Café",
  utensils: "Comida",
  "shopping-bag": "Compras",
  bus: "Transporte",
  zap: "Servicios",
  "heart-pulse": "Salud",
  tag: "General",
};

export interface QuickExpenseFormInput {
  amount: number;
  categoryId: string;
  accountId: string;
  description: string;
  notes: string;
}

export interface QuickShortcutFormInput {
  label: string;
  amount: number;
  categoryId: string;
  accountId: string;
  icon: ShortcutIconName;
}

export interface ExpenseTransaction {
  id: string;
  userId: string;
  accountId: string;
  categoryId: string | null;
  transactionType: string;
  amount: number;
  feeAmount: number;
  description: string;
  notes: string | null;
  occurredAt: string;
}

export interface QuickShortcut {
  id: string;
  userId: string;
  label: string;
  amount: number;
  categoryId: string | null;
  accountId: string | null;
  icon: ShortcutIconName;
  sortOrder: number;
}

export interface PendingUndoEntry {
  transactionId: string;
  accountId: string;
  label: string;
  amount: number;
  expiresAtMs: number;
}

export interface ParsedReceiptResult {
  amount: number | null;
  merchant: string;
  confidence: "HIGH" | "MEDIUM" | "LOW";
  rawText: string;
}
