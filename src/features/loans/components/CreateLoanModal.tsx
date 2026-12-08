"use client";

import { useState, type FormEvent } from "react";
import { HandCoins, X } from "lucide-react";
import { Button } from "@/shared/components/ui/Button";
import { Input } from "@/shared/components/ui/Input";
import type { Account } from "@/features/accounts/types";
import { formatCurrency } from "@/shared/utils/currency";
import {
  createLoanFormSchema,
  type CreateLoanFormInput,
} from "@/features/loans/types";

interface CreateLoanModalProps {
  accounts: readonly Account[];
  onClose: () => void;
  onCreate: (input: CreateLoanFormInput) => Promise<void>;
}

export function CreateLoanModal({
  accounts,
  onClose,
  onCreate,
}: CreateLoanModalProps) {
  const selectableAccounts = accounts.filter(
    (acc) => acc.accountType !== "FROZEN_SAVINGS"
  );
  const availableAccounts =
    selectableAccounts.length > 0 ? selectableAccounts : accounts;

  const todayIso = new Date().toISOString().slice(0, 10);
  const [sourceAccountId, setSourceAccountId] = useState(
    availableAccounts[0]?.id ?? ""
  );
  const [borrowerName, setBorrowerName] = useState("");
  const [principalAmount, setPrincipalAmount] = useState("");
  const [loanDate, setLoanDate] = useState(todayIso);
  const [dueDate, setDueDate] = useState("");
  const [notes, setNotes] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const parsed = createLoanFormSchema.safeParse({
      sourceAccountId,
      borrowerName,
      principalAmount,
      loanDate,
      dueDate,
      notes,
    });

    if (!parsed.success) {
      setErrorMessage(
        parsed.error.issues[0]?.message ?? "Revisa los datos del préstamo."
      );
      return;
    }

    setSubmitting(true);
    try {
      await onCreate(parsed.data);
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "No se pudo registrar el préstamo."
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
      aria-labelledby="create-loan-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-surface-border bg-surface p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HandCoins className="h-5 w-5 text-vault" />
            <h2
              id="create-loan-title"
              className="text-base font-bold text-ink"
            >
              Registrar préstamo personal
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

        <p className="mb-4 text-xs text-ink-muted">
          El monto prestado se descontará de tu cuenta de origen y pasará a{" "}
          <span className="font-semibold text-ink">
            Dinero Prestado por Cobrar
          </span>
          .
        </p>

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
            id="loan-borrower"
            label="Persona (deudor)"
            value={borrowerName}
            onChange={(e) => setBorrowerName(e.target.value)}
            placeholder="Ej. Carlos Pérez"
            required
          />

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="loan-source-account"
              className="text-xs font-medium uppercase tracking-wide text-ink-muted"
            >
              Cuenta de origen
            </label>
            <select
              id="loan-source-account"
              value={sourceAccountId}
              onChange={(e) => setSourceAccountId(e.target.value)}
              className="h-11 w-full rounded-xl border border-surface-border bg-canvas px-3.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
            >
              {availableAccounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name} ({acc.institution}) — {formatCurrency(acc.balance)}
                </option>
              ))}
            </select>
          </div>

          <Input
            id="loan-amount"
            label="Monto prestado ($)"
            type="number"
            step="0.01"
            min="0.01"
            placeholder="0.00"
            value={principalAmount}
            onChange={(e) => setPrincipalAmount(e.target.value)}
            className="tabular-nums"
            required
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              id="loan-date"
              label="Fecha del préstamo"
              type="date"
              value={loanDate}
              onChange={(e) => setLoanDate(e.target.value)}
              required
            />

            <Input
              id="loan-due-date"
              label="Fecha límite (opcional)"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>

          <Input
            id="loan-notes"
            label="Notas (opcional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Ej. Préstamo del fondo de ahorro"
          />

          <div className="mt-2 flex items-center justify-end gap-2">
            <Button variant="secondary" onClick={onClose} disabled={submitting}>
              Cancelar
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Registrando..." : "Otorgar préstamo"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
