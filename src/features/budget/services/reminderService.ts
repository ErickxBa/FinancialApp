"use client";

import { createSupabaseBrowserClient } from "@/shared/lib/supabase/client";
import { roundCurrency } from "@/shared/utils/math";
import { buildDateForMonth } from "@/features/budget/utils/reminderMath";
import type { BudgetCategory } from "@/features/budget/types";
import {
  payReminderRpcResultSchema,
  reminderRowSchema,
  type RecurringReminder,
  type ReminderFormInput,
} from "@/features/budget/reminderTypes";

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

export async function fetchRecurringReminders(): Promise<RecurringReminder[]> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("recurring_reminders")
    .select(
      "id, user_id, title, amount, due_day, next_due_date, category_id, account_id, last_paid_month, is_active, notes"
    )
    .eq("is_active", true)
    .order("next_due_date", { ascending: true });

  if (error) {
    throw new Error("No se pudieron cargar los recordatorios de pago.");
  }

  return (data ?? []).map(mapReminderRow);
}

export async function createRecurringReminder(
  userId: string,
  input: ReminderFormInput
): Promise<RecurringReminder> {
  const supabase = createSupabaseBrowserClient();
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
    .select(
      "id, user_id, title, amount, due_day, next_due_date, category_id, account_id, last_paid_month, is_active, notes"
    )
    .single();

  if (error || !data) {
    throw new Error("No se pudo crear el recordatorio.");
  }

  return mapReminderRow(data);
}

export async function updateRecurringReminder(
  reminderId: string,
  input: ReminderFormInput
): Promise<RecurringReminder> {
  const supabase = createSupabaseBrowserClient();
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
    .select(
      "id, user_id, title, amount, due_day, next_due_date, category_id, account_id, last_paid_month, is_active, notes"
    )
    .single();

  if (error || !data) {
    throw new Error("No se pudo actualizar el recordatorio.");
  }

  return mapReminderRow(data);
}

export async function deleteRecurringReminder(
  reminderId: string
): Promise<void> {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase
    .from("recurring_reminders")
    .delete()
    .eq("id", reminderId);

  if (error) {
    throw new Error("No se pudo eliminar el recordatorio.");
  }
}

export async function payRecurringReminder(
  reminderId: string,
  accountId: string | null
) {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase.rpc("pay_recurring_reminder", {
    p_reminder_id: reminderId,
    p_account_id: accountId,
  });

  if (error) {
    throw new Error(error.message || "No se pudo registrar el pago.");
  }

  return payReminderRpcResultSchema.parse(data);
}

export function buildDefaultRemindersSeed(
  userId: string,
  categories: readonly BudgetCategory[],
  defaultAccountId: string | null,
  referenceDate: Date = new Date()
) {
  const utilitiesCategory =
    categories.find((c) => c.name === "Servicios Básicos")?.id ??
    categories.find((c) => c.bucketType === "FIXED")?.id ??
    null;
  const subscriptionsCategory =
    categories.find((c) => c.name === "Suscripciones Digitales")?.id ??
    utilitiesCategory;

  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth();

  return [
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
}

export async function seedInitialReminders(
  userId: string,
  categories: readonly BudgetCategory[],
  defaultAccountId: string | null
): Promise<RecurringReminder[]> {
  const supabase = createSupabaseBrowserClient();
  const rows = buildDefaultRemindersSeed(userId, categories, defaultAccountId);
  const { data, error } = await supabase
    .from("recurring_reminders")
    .insert(rows)
    .select(
      "id, user_id, title, amount, due_day, next_due_date, category_id, account_id, last_paid_month, is_active, notes"
    );

  if (error) {
    throw new Error("No se pudieron inicializar los recordatorios.");
  }

  return (data ?? []).map(mapReminderRow);
}
