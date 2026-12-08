"use client";

import { useState, type FormEvent } from "react";
import { BellRing, X } from "lucide-react";
import { Button } from "@/shared/components/ui/Button";
import { Input } from "@/shared/components/ui/Input";
import type { Account } from "@/features/accounts/types";
import type { BudgetCategory } from "@/features/budget/types";
import { buildDateForMonth } from "@/features/budget/utils/reminderMath";
import {
  reminderFormSchema,
  type RecurringReminder,
  type ReminderFormInput,
} from "@/features/budget/reminderTypes";

interface ReminderFormModalProps {
  initialReminder: RecurringReminder | null;
  categories: readonly BudgetCategory[];
  accounts: readonly Account[];
  onClose: () => void;
  onSave: (input: ReminderFormInput) => Promise<void>;
}

export function ReminderFormModal({
  initialReminder,
  categories,
  accounts,
  onClose,
  onSave,
}: ReminderFormModalProps) {
  const isEditing = initialReminder !== null;
  const now = new Date();
  const defaultDay = initialReminder?.dueDay ?? 5;
  const defaultDate =
    initialReminder?.nextDueDate ??
    buildDateForMonth(now.getFullYear(), now.getMonth(), defaultDay);

  const [title, setTitle] = useState(initialReminder?.title ?? "");
  const [amount, setAmount] = useState(
    initialReminder ? initialReminder.amount.toFixed(2) : ""
  );
  const [dueDay, setDueDay] = useState(String(defaultDay));
  const [nextDueDate, setNextDueDate] = useState(defaultDate);
  const [categoryId, setCategoryId] = useState(
    initialReminder?.categoryId ??
      categories.find((c) => c.bucketType === "FIXED")?.id ??
      categories[0]?.id ??
      ""
  );
  const [accountId, setAccountId] = useState(
    initialReminder?.accountId ?? accounts[0]?.id ?? ""
  );
  const [notes, setNotes] = useState(initialReminder?.notes ?? "");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const parsed = reminderFormSchema.safeParse({
      title,
      amount,
      dueDay,
      nextDueDate,
      categoryId: categoryId || null,
      accountId: accountId || null,
      notes,
    });

    if (!parsed.success) {
      setErrorMessage(
        parsed.error.issues[0]?.message ?? "Revisa los datos del recordatorio."
      );
      return;
    }

    setSubmitting(true);
    try {
      await onSave(parsed.data);
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "No se pudo guardar el recordatorio."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reminder-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-surface-border bg-surface p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BellRing className="h-5 w-5 text-brand" />
            <h2
              id="reminder-modal-title"
              className="text-base font-bold text-ink"
            >
              {isEditing ? "Editar recordatorio fijo" : "Nuevo recordatorio fijo"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="rounded-lg p-1.5 text-ink-muted hover:bg-canvas hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {errorMessage ? (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-danger/40 bg-danger/10 p-3 text-xs font-medium text-danger"
          >
            {errorMessage}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5" noValidate>
          <Input
            id="rem-title"
            label="Nombre del compromiso"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ej. Servicios Básicos o Internet"
            required
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              id="rem-amount"
              label="Monto ($)"
              type="number"
              step="0.01"
              min="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="tabular-nums"
              required
            />

            <Input
              id="rem-due-day"
              label="Día habitual (1-31)"
              type="number"
              min="1"
              max="31"
              value={dueDay}
              onChange={(e) => setDueDay(e.target.value)}
              className="tabular-nums"
              required
            />
          </div>

          <Input
            id="rem-next-date"
            label="Próxima fecha de vencimiento"
            type="date"
            value={nextDueDate}
            onChange={(e) => setNextDueDate(e.target.value)}
            required
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="rem-category"
                className="text-xs font-medium uppercase tracking-wide text-ink-muted"
              >
                Categoría
              </label>
              <select
                id="rem-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="h-11 w-full rounded-xl border border-surface-border bg-canvas px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="rem-account"
                className="text-xs font-medium uppercase tracking-wide text-ink-muted"
              >
                Cuenta predeterminada
              </label>
              <select
                id="rem-account"
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                className="h-11 w-full rounded-xl border border-surface-border bg-canvas px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
              >
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <Input
            id="rem-notes"
            label="Notas (opcional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Ej. Google, Spotify, Netflix"
          />

          <div className="mt-1 flex items-center justify-end gap-2">
            <Button variant="secondary" onClick={onClose} disabled={submitting}>
              Cancelar
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting
                ? "Guardando..."
                : isEditing
                  ? "Guardar cambios"
                  : "Crear recordatorio"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
