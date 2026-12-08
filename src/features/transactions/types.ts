import { z } from "zod";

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

export const UNDO_WINDOW_MS = 5000;

export const quickExpenseFormSchema = z.object({
  amount: z.coerce
    .number({ invalid_type_error: "Ingresa un monto numérico válido." })
    .positive("El monto debe ser mayor a $0.00.")
    .max(999999, "El monto supera el límite permitido."),
  categoryId: z.string().min(1, "Selecciona una categoría."),
  accountId: z.string().min(1, "Selecciona una cuenta."),
  description: z
    .string()
    .trim()
    .max(120, "La descripción no debe superar 120 caracteres.")
    .optional()
    .default(""),
  notes: z
    .string()
    .trim()
    .max(240, "La nota no debe superar 240 caracteres.")
    .optional()
    .default(""),
});

export const quickShortcutFormSchema = z.object({
  label: z
    .string()
    .trim()
    .min(2, "La etiqueta debe tener al menos 2 caracteres.")
    .max(40, "La etiqueta no debe superar 40 caracteres."),
  amount: z.coerce
    .number({ invalid_type_error: "Ingresa un monto válido." })
    .positive("El monto debe ser mayor a $0.00.")
    .max(9999, "El monto de un atajo no debe superar $9,999.00."),
  categoryId: z.string().min(1, "Selecciona una categoría."),
  accountId: z.string().min(1, "Selecciona una cuenta predeterminada."),
  icon: z.enum(SHORTCUT_ICON_VALUES),
});

export const transactionRowSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  account_id: z.string(),
  category_id: z.string().nullable(),
  transaction_type: z.string(),
  amount: z.coerce.number(),
  fee_amount: z.coerce.number(),
  description: z.string(),
  notes: z.string().nullable(),
  occurred_at: z.string(),
});

export const quickShortcutRowSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  label: z.string(),
  amount: z.coerce.number(),
  category_id: z.string().nullable(),
  account_id: z.string().nullable(),
  icon: z.string(),
  sort_order: z.coerce.number(),
});

export const logExpenseRpcResultSchema = z.object({
  transaction_id: z.string(),
  account_id: z.string(),
  category_id: z.string().nullable(),
  amount: z.coerce.number(),
  new_balance: z.coerce.number(),
  description: z.string(),
  notes: z.string().nullable(),
  occurred_at: z.string(),
});

export const undoExpenseRpcResultSchema = z.object({
  reverted: z.boolean(),
  transaction_id: z.string(),
  account_id: z.string(),
  restored_amount: z.coerce.number(),
  new_balance: z.coerce.number(),
});

export type QuickExpenseFormInput = z.infer<typeof quickExpenseFormSchema>;
export type QuickShortcutFormInput = z.infer<typeof quickShortcutFormSchema>;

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
