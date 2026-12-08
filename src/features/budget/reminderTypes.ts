import { z } from "zod";

export const reminderFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "El título debe tener al menos 2 caracteres.")
    .max(80, "El título no debe superar 80 caracteres."),
  amount: z.coerce
    .number({ invalid_type_error: "Ingresa un monto numérico válido." })
    .positive("El monto debe ser mayor a $0.00.")
    .max(999999, "El monto supera el límite permitido."),
  dueDay: z.coerce
    .number({ invalid_type_error: "Ingresa un día de vencimiento válido." })
    .int("El día debe ser un número entero.")
    .min(1, "El día debe estar entre 1 y 31.")
    .max(31, "El día debe estar entre 1 y 31."),
  nextDueDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "La fecha de vencimiento es obligatoria."),
  categoryId: z.string().nullable().optional().default(null),
  accountId: z.string().nullable().optional().default(null),
  notes: z
    .string()
    .trim()
    .max(240, "Las notas no deben superar 240 caracteres.")
    .optional()
    .default(""),
});

export const reminderRowSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  title: z.string(),
  amount: z.coerce.number(),
  due_day: z.coerce.number(),
  next_due_date: z.string(),
  category_id: z.string().nullable(),
  account_id: z.string().nullable(),
  last_paid_month: z.string().nullable(),
  is_active: z.boolean(),
  notes: z.string().nullable(),
});

export const payReminderRpcResultSchema = z.object({
  reminder_id: z.string(),
  transaction_id: z.string(),
  account_id: z.string(),
  new_balance: z.coerce.number(),
  next_due_date: z.string(),
  last_paid_month: z.string(),
  amount: z.coerce.number(),
});

export type ReminderFormInput = z.infer<typeof reminderFormSchema>;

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
