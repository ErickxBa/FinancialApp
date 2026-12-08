"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Scale, X } from "lucide-react";
import { Button } from "@/shared/components/ui/Button";
import { Input } from "@/shared/components/ui/Input";
import { formatCurrency, parseCurrencyInput } from "@/shared/utils/currency";
import { calculateReconciliationDelta } from "@/features/accounts/utils/accountMath";
import {
  reconcileFormSchema,
  type Account,
  type ReconcileFormInput,
} from "@/features/accounts/types";

interface ReconcileModalProps {
  account: Account;
  onClose: () => void;
  onConfirmReconcile: (input: ReconcileFormInput) => Promise<void>;
}

export function ReconcileModal({
  account,
  onClose,
  onConfirmReconcile,
}: ReconcileModalProps) {
  const [realBalanceRaw, setRealBalanceRaw] = useState(
    account.balance.toFixed(2)
  );
  const [notes, setNotes] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const preview = useMemo(() => {
    const parsed = parseCurrencyInput(realBalanceRaw);
    if (parsed === null) {
      return null;
    }
    return calculateReconciliationDelta(account.balance, parsed);
  }, [account.balance, realBalanceRaw]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const parsed = reconcileFormSchema.safeParse({
      accountId: account.id,
      realBalance: realBalanceRaw,
      notes,
    });

    if (!parsed.success) {
      setErrorMessage(
        parsed.error.issues[0]?.message ?? "Ingresa un saldo real válido."
      );
      return;
    }

    setSubmitting(true);
    try {
      await onConfirmReconcile(parsed.data);
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "No se pudo registrar la conciliación."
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
      aria-labelledby="reconcile-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-surface-border bg-surface p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Scale className="h-5 w-5 text-brand" />
            <h2
              id="reconcile-modal-title"
              className="text-base font-bold text-ink"
            >
              Cuadrar saldo real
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
          Cuenta: <span className="font-semibold text-ink">{account.name}</span>{" "}
          ({account.institution}). Se registrará un movimiento en la categoría{" "}
          <span className="font-semibold text-ink">Ajuste de conciliación</span>{" "}
          sin alterar tu historial.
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
          <div className="flex items-center justify-between rounded-xl border border-surface-border bg-canvas px-3.5 py-2.5 text-xs">
            <span className="text-ink-muted">Saldo registrado en la app</span>
            <span className="tabular-nums font-bold text-ink">
              {formatCurrency(account.balance)}
            </span>
          </div>

          <Input
            id="real-balance"
            label="Saldo real en tu banco o billetera ($)"
            type="number"
            step="0.01"
            value={realBalanceRaw}
            onChange={(e) => setRealBalanceRaw(e.target.value)}
            className="tabular-nums"
            required
          />

          <Input
            id="reconcile-notes"
            label="Motivo del ajuste (opcional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Ej. Redondeo o comisión bancaria no registrada"
          />

          {preview ? (
            <div className="flex items-center justify-between rounded-xl border border-surface-border bg-canvas px-3.5 py-2.5 text-xs">
              <span className="text-ink-muted">Diferencia (delta)</span>
              <span
                className={`tabular-nums font-bold ${
                  preview.delta > 0
                    ? "text-growth"
                    : preview.delta < 0
                      ? "text-danger"
                      : "text-ink-muted"
                }`}
              >
                {preview.delta > 0 ? "+" : ""}
                {formatCurrency(preview.delta)}
              </span>
            </div>
          ) : null}

          <div className="mt-1 flex items-center justify-end gap-2">
            <Button variant="secondary" onClick={onClose} disabled={submitting}>
              Cancelar
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Conciliando..." : "Confirmar ajuste"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
