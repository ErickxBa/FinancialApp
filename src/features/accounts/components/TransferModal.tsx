"use client";

import { useMemo, useState, type FormEvent } from "react";
import { ArrowRightLeft, Info, X } from "lucide-react";
import { Button } from "@/shared/components/ui/Button";
import { Input } from "@/shared/components/ui/Input";
import { formatCurrency, parseCurrencyInput } from "@/shared/utils/currency";
import { calculateTransferBreakdown } from "@/features/accounts/utils/accountMath";
import {
  transferFormSchema,
  type Account,
  type TransferFormInput,
} from "@/features/accounts/types";

interface TransferModalProps {
  accounts: readonly Account[];
  defaultSourceAccountId?: string;
  onClose: () => void;
  onConfirmTransfer: (input: TransferFormInput) => Promise<void>;
}

export function TransferModal({
  accounts,
  defaultSourceAccountId,
  onClose,
  onConfirmTransfer,
}: TransferModalProps) {
  const initialSourceId = defaultSourceAccountId ?? accounts[0]?.id ?? "";
  const initialTargetId =
    accounts.find((acc) => acc.id !== initialSourceId)?.id ?? "";

  const [sourceAccountId, setSourceAccountId] = useState(initialSourceId);
  const [targetAccountId, setTargetAccountId] = useState(initialTargetId);
  const [amountRaw, setAmountRaw] = useState("");
  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const sourceAccount = useMemo(
    () => accounts.find((acc) => acc.id === sourceAccountId) ?? null,
    [accounts, sourceAccountId]
  );

  const targetAccount = useMemo(
    () => accounts.find((acc) => acc.id === targetAccountId) ?? null,
    [accounts, targetAccountId]
  );

  const breakdown = useMemo(() => {
    const numericAmount = parseCurrencyInput(amountRaw) ?? 0;
    if (!sourceAccount || !targetAccount) {
      return {
        amount: numericAmount,
        feeAmount: 0,
        totalDebited: numericAmount,
        isInterbankFeeApplied: false,
      };
    }
    return calculateTransferBreakdown(
      sourceAccount,
      targetAccount,
      numericAmount
    );
  }, [amountRaw, sourceAccount, targetAccount]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const parsed = transferFormSchema.safeParse({
      sourceAccountId,
      targetAccountId,
      amount: amountRaw,
      description,
      notes,
    });

    if (!parsed.success) {
      setErrorMessage(
        parsed.error.issues[0]?.message ?? "Revisa los datos de la transferencia."
      );
      return;
    }

    setSubmitting(true);
    try {
      await onConfirmTransfer(parsed.data);
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "No se pudo ejecutar la transferencia."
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
      aria-labelledby="transfer-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-surface-border bg-surface p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ArrowRightLeft className="h-5 w-5 text-brand" />
            <h2
              id="transfer-modal-title"
              className="text-base font-bold text-ink"
            >
              Transferir entre cuentas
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
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="transfer-source"
              className="text-xs font-medium uppercase tracking-wide text-ink-muted"
            >
              Cuenta de origen
            </label>
            <select
              id="transfer-source"
              value={sourceAccountId}
              onChange={(e) => setSourceAccountId(e.target.value)}
              className="h-11 w-full rounded-xl border border-surface-border bg-canvas px-3.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
            >
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name} ({acc.institution}) — {formatCurrency(acc.balance)}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="transfer-target"
              className="text-xs font-medium uppercase tracking-wide text-ink-muted"
            >
              Cuenta de destino
            </label>
            <select
              id="transfer-target"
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
            id="transfer-amount"
            label="Monto a transferir ($)"
            type="number"
            step="0.01"
            min="0.01"
            placeholder="0.00"
            value={amountRaw}
            onChange={(e) => setAmountRaw(e.target.value)}
            className="tabular-nums"
            required
          />

          <Input
            id="transfer-description"
            label="Descripción (opcional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ej. Fondeo Deuna! o Ahorro mensual"
          />

          <Input
            id="transfer-notes"
            label="Notas (opcional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Ej. Referencia o comprobante"
          />

          <div className="rounded-xl border border-surface-border bg-canvas p-3.5 text-xs">
            <div className="mb-2 flex items-center gap-1.5 font-semibold text-ink">
              <Info className="h-3.5 w-3.5 text-brand" />
              <span>Vista previa de comisión en tiempo real</span>
            </div>

            <div className="flex items-center justify-between py-1 text-ink-muted">
              <span>Monto recibido en destino</span>
              <span className="tabular-nums font-semibold text-ink">
                {formatCurrency(breakdown.amount)}
              </span>
            </div>

            <div className="flex items-center justify-between py-1 text-ink-muted">
              <span>Comisión interbancaria</span>
              <span
                className={`tabular-nums font-semibold ${
                  breakdown.isInterbankFeeApplied
                    ? "text-danger"
                    : "text-growth"
                }`}
              >
                {formatCurrency(breakdown.feeAmount)}
              </span>
            </div>

            <div className="mt-1.5 flex items-center justify-between border-t border-surface-border pt-2 font-bold text-ink">
              <span>Total debitado de origen</span>
              <span className="tabular-nums">
                {formatCurrency(breakdown.totalDebited)}
              </span>
            </div>

            <p className="mt-2 text-[11px] text-ink-muted">
              {breakdown.isInterbankFeeApplied
                ? "Aplica comisión interbancaria por transferencia entre bancos distintos."
                : "Transferencia sin comisión (mismo banco, efectivo o billetera digital)."}
            </p>
          </div>

          <div className="mt-1 flex items-center justify-end gap-2">
            <Button variant="secondary" onClick={onClose} disabled={submitting}>
              Cancelar
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Transfiriendo..." : "Confirmar transferencia"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
