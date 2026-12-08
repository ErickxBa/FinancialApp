import { buildDateForMonth } from "@backend/domain/reminder.engine";
import {
  payReminderRpcResultSchema,
  reminderRowSchema,
} from "@backend/schemas/reminder.schema";
import { requireAuthenticatedServerClient } from "@backend/repositories/supabase.server";
import type {
  BudgetCategory,
  PayReminderExecutionResult,
  RecurringReminder,
  ReminderFormInput,
} from "@shared/types";
import { roundCurrency } from "@shared/utils/math";

const REMINDER_SELECT =
  "id, user_id, title, amount, due_day, next_due_date, category_id, account_id, last_paid_month, is_active, notes";

function mapReminderRow(raw: unknown): RecurringReminder {
  const row = reminderRowSchema.parse(raw);
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    amount: roundCurrency(row.amount),
    dueDay: row.due_day,
    nextDueDate: row.next_due_date,
    categoryId: row.category_id,
    accountId: row.account_id,
    lastPaidMonth: row.last_paid_month,
    isActive: row.is_active,
    notes: row.notes,
  };
}

export const reminderRepository = {
  async listActive(): Promise<RecurringReminder[]> {
    const { supabase } = await requireAuthenticatedServerClient();
    const { data, error } = await supabase
      .from("recurring_reminders")
      .select(REMINDER_SELECT)
      .eq("is_active", true)
      .order("next_due_date", { ascending: true });

    if (error) {
      throw new Error("No se pudieron cargar los recordatorios de pago.");
    }

    return (data ?? []).map(mapReminderRow);
  },

  async create(input: ReminderFormInput): Promise<RecurringReminder> {
    const { supabase, userId } = await requireAuthenticatedServerClient();
    const { data, error } = await supabase
      .from("recurring_reminders")
      .insert({
        user_id: userId,
        title: input.title,
        amount: roundCurrency(input.amount),
        due_day: input.dueDay,
        next_due_date: input.nextDueDate,
        category_id: input.categoryId ? input.categoryId : null,
        account_id: input.accountId ? input.accountId : null,
        notes: input.notes ? input.notes : null,
      })
      .select(REMINDER_SELECT)
      .single();

    if (error || !data) {
      throw new Error("No se pudo crear el recordatorio.");
    }

    return mapReminderRow(data);
  },

  async update(
    reminderId: string,
    input: ReminderFormInput
  ): Promise<RecurringReminder> {
    const { supabase } = await requireAuthenticatedServerClient();
    const { data, error } = await supabase
      .from("recurring_reminders")
      .update({
        title: input.title,
        amount: roundCurrency(input.amount),
        due_day: input.dueDay,
        next_due_date: input.nextDueDate,
        category_id: input.categoryId ? input.categoryId : null,
        account_id: input.accountId ? input.accountId : null,
        notes: input.notes ? input.notes : null,
      })
      .eq("id", reminderId)
      .select(REMINDER_SELECT)
      .single();

    if (error || !data) {
      throw new Error("No se pudo actualizar el recordatorio.");
    }

    return mapReminderRow(data);
  },

  async remove(reminderId: string): Promise<void> {
    const { supabase } = await requireAuthenticatedServerClient();
    const { error } = await supabase
      .from("recurring_reminders")
      .delete()
      .eq("id", reminderId);

    if (error) {
      throw new Error("No se pudo eliminar el recordatorio.");
    }
  },

  async payReminderRpc(
    reminderId: string,
    accountId: string | null
  ): Promise<PayReminderExecutionResult> {
    const { supabase } = await requireAuthenticatedServerClient();
    const { data, error } = await supabase.rpc("pay_recurring_reminder", {
      p_reminder_id: reminderId,
      p_account_id: accountId,
    });

    if (error) {
      throw new Error(error.message || "No se pudo registrar el pago.");
    }

    const parsed = payReminderRpcResultSchema.parse(data);
    return {
      reminderId: parsed.reminder_id,
      transactionId: parsed.transaction_id,
      accountId: parsed.account_id,
      newBalance: roundCurrency(parsed.new_balance),
      nextDueDate: parsed.next_due_date,
      lastPaidMonth: parsed.last_paid_month,
      amount: roundCurrency(parsed.amount),
    };
  },

  async seedDefaultsIfEmpty(
    categories: readonly BudgetCategory[],
    defaultAccountId: string | null
  ): Promise<RecurringReminder[]> {
    const { supabase, userId } = await requireAuthenticatedServerClient();
    const utilitiesCategory =
      categories.find((c) => c.name === "Servicios Básicos")?.id ??
      categories.find((c) => c.bucketType === "FIXED")?.id ??
      null;
    const subscriptionsCategory =
      categories.find((c) => c.name === "Suscripciones Digitales")?.id ??
      utilitiesCategory;

    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();

    const rows = [
      {
        user_id: userId,
        title: "Servicios Básicos",
        amount: 60,
        due_day: 5,
        next_due_date: buildDateForMonth(year, month, 5),
        category_id: utilitiesCategory,
        account_id: defaultAccountId,
        last_paid_month: null,
        is_active: true,
        notes: "Agua, luz e internet mensual",
      },
      {
        user_id: userId,
        title: "Suscripciones (Google, Spotify, Netflix)",
        amount: 15,
        due_day: 15,
        next_due_date: buildDateForMonth(year, month, 15),
        category_id: subscriptionsCategory,
        account_id: defaultAccountId,
        last_paid_month: null,
        is_active: true,
        notes: "Paquete mensual de suscripciones digitales",
      },
    ];

    const { data, error } = await supabase
      .from("recurring_reminders")
      .insert(rows)
      .select(REMINDER_SELECT);

    if (error) {
      throw new Error("No se pudieron inicializar los recordatorios.");
    }

    return (data ?? []).map(mapReminderRow);
  },
};
