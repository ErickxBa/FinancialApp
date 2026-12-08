"use client";

import { useMemo, useState, type FormEvent } from "react";
import { ArrowDownLeft, X } from "lucide-react";
import { Button } from "@/shared/components/ui/Button";
import { Input } from "@/shared/components/ui/Input";
import type { Account } from "@/features/accounts/types";
import { formatCurrency, parseCurrencyInput } from "@/shared/utils/currency";
import { roundCurrency, subtractCurrency } from "@/shared/utils/math";
import {
  repayLoanFormSchema,
  type PersonalLoan,
  type RepayLoanFormInput,
} from "@/features/loans/types";

interface RepayLoanModalProps {
  loan: PersonalLoan;
  accounts: readonly Account[];
  onClose: () => void;
  onRepay: (input: RepayLoanFormInput) => Promise<void>;
}

export function RepayLoanModal({
  loan,
  accounts,
  onClose,
  onRepay,
}: RepayLoanModalProps) {
  const defaultAccount =
    accounts.find((a) => a.id === loan.sourceAccountId) ?? accounts[0];
  const [targetAccountId, setTargetAccountId] = useState(
    defaultAccount?.id ?? ""
  );
  const [repaymentRaw, setRepaymentRaw] = useState("");
  const [notes, setNotes] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const previewRemaining = useMemo(() => {
    const parsed = parseCurrencyInput(repaymentRaw);
    if (parsed === null || parsed <= 0) {
      return null;
    }
    return subtractCurrency(loan.remainingBalance, parsed);
  }, [loan.remainingBalance, repaymentRaw]);

  const exceedsBalance =
    previewRemaining !== null && roundCurrency(previewRemaining) < 0;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const parsed = repayLoanFormSchema.safeParse({
      loanId: loan.id,
      targetAccountId,
      repaymentAmount: repaymentRaw,
      notes,
    });

    if (!parsed.success) {
      setErrorMessage(
        parsed.error.issues[0]?.message ?? "Revisa el monto del abono."
      );
      return;
    }

    if (roundCurrency(parsed.data.repaymentAmount) > loan.remainingBalance) {
      setErrorMessage(
        `El abono no puede superar el saldo pendiente (${formatCurrency(
          loan.remainingBalance
        )}).`
      );
      return;
    }

    setSubmitting(true);
    try {
      await onRepay(parsed.data);
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "No se pudo registrar el abono."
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
      aria-labelledby="repay-loan-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-surface-border bg-surface p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ArrowDownLeft className="h-5 w-5 text-growth" />
            <h2 id="repay-loan-title" className="text-base font-bold text-ink">
              Registrar abono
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

        <div className="mb-4 flex items-center justify-between rounded-xl border border-surface-border bg-canvas px-3.5 py-2.5 text-xs">
          <div>
            <p className="font-semibold text-ink">{loan.borrowerName}</p>
            <p className="text-ink-muted">Saldo pendiente por cobrar</p>
          </div>
          <span className="tabular-nums text-base font-bold text-vault">
            {formatCurrency(loan.remainingBalance)}
          </span>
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
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="repay-amount"
                className="text-xs font-medium uppercase tracking-wide text-ink-muted"
              >
                Monto del abono ($)
              </label>
              <button
                type="button"
                onClick={() => setRepaymentRaw(loan.remainingBalance.toFixed(2))}
                className="text-[11px] font-semibold text-brand hover:underline"
              >
                Pagar saldo completo
              </button>
            </div>
            <Input
              id="repay-amount"
              type="number"
              step="0.01"
              min="0.01"
              max={loan.remainingBalance}
              placeholder="0.00"
              value={repaymentRaw}
              onChange={(e) => setRepaymentRaw(e.target.value)}
              className="tabular-nums"
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="repay-target-account"
              className="text-xs font-medium uppercase tracking-wide text-ink-muted"
            >
              Cuenta donde ingresa el dinero
            </label>
            <select
              id="repay-target-account"
              value={targetAccountId}
              onChange={(e) => setTargetAccountId(e.target.value)}
              className="h-11 w-full rounded-xl border border-surface-border bg-canvas px-3.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
            >
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name} ({acc.institution}) — {formatCurrency(acc.balance)}
                </option>
              ))}
            </select>
          </div>

          <Input
            id="repay-notes"
            label="Nota del abono (opcional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Ej. Transferencia Deuna! primer abono"
          />

          {previewRemaining !== null ? (
            <div className="flex items-center justify-between rounded-xl border border-surface-border bg-canvas px-3.5 py-2.5 text-xs">
              <span className="text-ink-muted">Nuevo saldo pendiente</span>
              <span
                className={`tabular-nums font-bold ${
                  exceedsBalance
                    ? "text-danger"
                    : previewRemaining === 0
                      ? "text-growth"
                      : "text-ink"
                }`}
              >
                {exceedsBalance
                  ? "Excede el saldo"
                  : previewRemaining === 0
                    ? "$0.00 (Pagado)"
                    : `${formatCurrency(previewRemaining)} (Abono parcial)`}
              </span>
            </div>
          ) : null}

          <div className="mt-1 flex items-center justify-end gap-2">
            <Button variant="secondary" onClick={onClose} disabled={submitting}>
              Cancelar
            </Button>
            <Button type="submit" disabled={submitting || exceedsBalance}>
              {submitting ? "Registrando..." : "Confirmar abono"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
