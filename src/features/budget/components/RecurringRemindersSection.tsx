"use client";

import { useState } from "react";
import {
  BellRing,
  Check,
  CheckCircle2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { Button } from "@/shared/components/ui/Button";
import { Card } from "@/shared/components/ui/Card";
import { usePrivacyMode } from "@/shared/hooks/usePrivacyMode";
import type { Account } from "@/features/accounts/types";
import type { BudgetCategory } from "@/features/budget/types";
import { useReminders } from "@/features/budget/hooks/useReminders";
import { getReminderCountdown } from "@/features/budget/utils/reminderMath";
import { ReminderFormModal } from "@/features/budget/components/ReminderFormModal";
import type {
  RecurringReminder,
  ReminderCountdownStatus,
  ReminderFormInput,
} from "@/features/budget/reminderTypes";

interface RecurringRemindersSectionProps {
  userId: string;
  supabaseConfigured: boolean;
  categories: readonly BudgetCategory[];
  accounts: readonly Account[];
}

function getCountdownBadgeStyle(status: ReminderCountdownStatus): string {
  switch (status) {
    case "OVERDUE":
    case "DUE_TODAY":
      return "bg-danger/15 text-danger";
    case "DUE_SOON":
      return "bg-vault/15 text-vault";
    case "UPCOMING":
    default:
      return "bg-brand/12 text-brand";
  }
}

export function RecurringRemindersSection({
  userId,
  supabaseConfigured,
  categories,
  accounts,
}: RecurringRemindersSectionProps) {
  const { formatMoney } = usePrivacyMode();
  const {
    reminders,
    loading,
    errorMessage,
    createReminder,
    updateReminder,
    deleteReminder,
    markReminderAsPaid,
  } = useReminders({
    userId,
    supabaseConfigured,
    categories,
    accounts,
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingReminder, setEditingReminder] =
    useState<RecurringReminder | null>(null);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const accountNames = new Map(accounts.map((a) => [a.id, a.name]));

  async function handleSave(input: ReminderFormInput) {
    if (editingReminder) {
      await updateReminder(editingReminder.id, input);
      setActionMessage("Recordatorio actualizado.");
    } else {
      await createReminder(input);
      setActionMessage("Recordatorio creado.");
    }
  }

  async function handlePay(reminder: RecurringReminder) {
    setActionError(null);
    setActionMessage(null);
    setPayingId(reminder.id);
    try {
      const nextDueDate = await markReminderAsPaid(reminder);
      setActionMessage(
        `Pago de ${reminder.title} (${formatMoney(
          reminder.amount
        )}) registrado. Próximo vencimiento: ${nextDueDate}.`
      );
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "No se pudo marcar el recordatorio como pagado."
      );
    } finally {
      setPayingId(null);
    }
  }

  async function handleDelete(reminder: RecurringReminder) {
    setActionError(null);
    await deleteReminder(reminder.id);
    setActionMessage(`Recordatorio "${reminder.title}" eliminado.`);
  }

  return (
    <Card>
      <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2">
          <BellRing className="h-4 w-4 text-vault" />
          <div>
            <h2 className="text-sm font-bold text-ink">
              Recordatorios de pagos fijos
            </h2>
            <p className="tabular-nums text-xs text-ink-muted">
              Servicios básicos ({formatMoney(60)}), suscripciones ({formatMoney(15)}) y compromisos recurrentes.
            </p>
          </div>
        </div>

        <Button
          variant="secondary"
          size="sm"
          disabled={accounts.length === 0}
          onClick={() => {
            setEditingReminder(null);
            setModalOpen(true);
          }}
        >
          <Plus className="h-3.5 w-3.5" />
          Nuevo recordatorio
        </Button>
      </div>

      {actionMessage ? (
        <div className="mb-3 flex items-center justify-between rounded-xl border border-growth/40 bg-growth/10 px-3 py-2 text-xs font-medium text-growth">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {actionMessage}
          </span>
          <button
            type="button"
            onClick={() => setActionMessage(null)}
            className="underline"
          >
            Ocultar
          </button>
        </div>
      ) : null}

      {actionError || errorMessage ? (
        <div
          role="alert"
          className="mb-3 rounded-xl border border-danger/40 bg-danger/10 px-3 py-2 text-xs font-medium text-danger"
        >
          {actionError ?? errorMessage}
        </div>
      ) : null}

      {loading ? (
        <p className="text-xs text-ink-muted">Cargando recordatorios...</p>
      ) : reminders.length === 0 ? (
        <p className="rounded-xl border border-dashed border-surface-border bg-canvas p-4 text-center text-xs text-ink-muted">
          No tienes recordatorios activos. Agrega tus pagos fijos mensuales.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {reminders.map((reminder) => {
            const countdown = getReminderCountdown(reminder.nextDueDate);
            const accountLabel = reminder.accountId
              ? accountNames.get(reminder.accountId) ?? "Cuenta predeterminada"
              : accounts[0]?.name ?? "Sin cuenta";
            const isPaying = payingId === reminder.id;

            return (
              <div
                key={reminder.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-surface-border bg-canvas p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-ink">
                      {reminder.title}
                    </h3>
                    <p className="text-[11px] text-ink-muted">
                      Cuenta: {accountLabel}
                      {reminder.notes ? ` · ${reminder.notes}` : ""}
                    </p>
                  </div>

                  <span className="tabular-nums text-base font-extrabold text-ink">
                    {formatMoney(reminder.amount)}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-surface-border pt-3">
                  <span
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${getCountdownBadgeStyle(
                      countdown.status
                    )}`}
                  >
                    {countdown.badgeLabel}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      disabled={isPaying}
                      onClick={() => void handlePay(reminder)}
                    >
                      <Check className="h-3.5 w-3.5" />
                      {isPaying ? "Pagando..." : "Marcar como pagado"}
                    </Button>

                    <button
                      type="button"
                      onClick={() => {
                        setEditingReminder(reminder);
                        setModalOpen(true);
                      }}
                      aria-label={`Editar ${reminder.title}`}
                      className="rounded-lg border border-surface-border bg-surface p-2 text-ink-muted hover:text-ink"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleDelete(reminder)}
                      aria-label={`Eliminar ${reminder.title}`}
                      className="rounded-lg border border-surface-border bg-surface p-2 text-danger/80 hover:bg-danger/10 hover:text-danger"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen ? (
        <ReminderFormModal
          initialReminder={editingReminder}
          categories={categories}
          accounts={accounts}
          onClose={() => {
            setModalOpen(false);
            setEditingReminder(null);
          }}
          onSave={handleSave}
        />
      ) : null}
    </Card>
  );
}
