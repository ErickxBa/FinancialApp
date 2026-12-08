import { z } from "zod";
import { SHORTCUT_ICON_VALUES } from "@shared/types";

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
