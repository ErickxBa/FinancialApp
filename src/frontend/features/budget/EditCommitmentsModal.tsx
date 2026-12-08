"use client";

import { useMemo, useState, type FormEvent } from "react";
import { AlertTriangle, Lock, ShieldCheck, X } from "lucide-react";
import { updateCommitmentsSchema } from "@backend/schemas/budget.schema";
import { Button } from "@frontend/components/ui/Button";
import { Input } from "@frontend/components/ui/Input";
import { getPinRecord, verifyQuickPin } from "@frontend/lib/pin-crypto";
import { formatCurrency, parseCurrencyInput } from "@shared/utils/currency";
import { addCurrency, roundCurrency, subtractCurrency } from "@shared/utils/math";

interface EditCommitmentsModalProps {
  userId: string;
  monthlyIncome: number;
  investmentAllocation: number;
  frozenFamilyAmount: number;
  initialUtilities: number;
  initialSubscriptions: number;
  onClose: () => void;
  onSave: (utilitiesAmount: number, subscriptionsAmount: number) => Promise<void>;
}

export function EditCommitmentsModal({
  userId,
  monthlyIncome,
  investmentAllocation,
  frozenFamilyAmount,
  initialUtilities,
  initialSubscriptions,
  onClose,
  onSave,
}: EditCommitmentsModalProps) {
  const [utilitiesRaw, setUtilitiesRaw] = useState(
    initialUtilities.toFixed(2)
  );
  const [subscriptionsRaw, setSubscriptionsRaw] = useState(
    initialSubscriptions.toFixed(2)
  );
  const [confirmImpact, setConfirmImpact] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const hasPinConfigured = useMemo(() => getPinRecord(userId) !== null, [userId]);

  const preview = useMemo(() => {
    const utilities = parseCurrencyInput(utilitiesRaw) ?? 0;
    const subscriptions = parseCurrencyInput(subscriptionsRaw) ?? 0;
    const totalCommitted = addCurrency(
      addCurrency(utilities, subscriptions),
      frozenFamilyAmount
    );
    const totalAllocated = addCurrency(totalCommitted, investmentAllocation);
    const nextOperable = subtractCurrency(monthlyIncome, totalAllocated);
    const previousTotal = addCurrency(
      addCurrency(initialUtilities, initialSubscriptions),
      frozenFamilyAmount
    );
    const isIncreasing = roundCurrency(totalCommitted) > roundCurrency(previousTotal);

    return {
      utilities,
      subscriptions,
      totalCommitted,
      nextOperable,
      isIncreasing,
      exceedsIncome: nextOperable < 0,
    };
  }, [
    frozenFamilyAmount,
    initialSubscriptions,
    initialUtilities,
    investmentAllocation,
    monthlyIncome,
    subscriptionsRaw,
    utilitiesRaw,
  ]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const parsed = updateCommitmentsSchema.safeParse({
      utilitiesAmount: utilitiesRaw,
      subscriptionsAmount: subscriptionsRaw,
      confirmLiquidityImpact: confirmImpact,
    });

    if (!parsed.success) {
      setErrorMessage(
        parsed.error.issues[0]?.message ??
          "Revisa los montos de compromisos."
      );
      return;
    }

    if (preview.exceedsIncome) {
      setErrorMessage(
        "La suma de compromisos e inversión supera tu ingreso mensual disponible."
      );
      return;
    }

    if (hasPinConfigured) {
      const record = getPinRecord(userId);
      if (record) {
        const validPin = await verifyQuickPin(pinInput, record, userId);
        if (!validPin) {
          setErrorMessage("PIN de seguridad incorrecto.");
          return;
        }
      }
    }

    setSubmitting(true);
    try {
      await onSave(
        parsed.data.utilitiesAmount,
        parsed.data.subscriptionsAmount
      );
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "No se pudieron actualizar los compromisos."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-commitments-title"
    >
      <div className="modal-panel max-w-md">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-vault" />
            <h2
              id="edit-commitments-title"
              className="text-base font-bold text-ink"
            >
              Editar compromisos fijos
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
          Puedes ajustar servicios básicos y suscripciones. El{" "}
          <span className="font-semibold text-ink">
            ahorro congelado familiar ({formatCurrency(frozenFamilyAmount)})
          </span>{" "}
          permanece protegido y bloqueado.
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
            id="commitments-utilities"
            label="Servicios básicos ($)"
            type="number"
            step="0.01"
            min="0"
            value={utilitiesRaw}
            onChange={(e) => setUtilitiesRaw(e.target.value)}
            className="currency-value"
            required
          />

          <Input
            id="commitments-subscriptions"
            label="Suscripciones digitales ($)"
            type="number"
            step="0.01"
            min="0"
            value={subscriptionsRaw}
            onChange={(e) => setSubscriptionsRaw(e.target.value)}
            className="currency-value"
            required
          />

          <div className="flex items-center justify-between rounded-xl border border-surface-border bg-canvas px-3.5 py-2.5 text-xs">
            <span className="flex items-center gap-1.5 text-ink-muted">
              <Lock className="h-3.5 w-3.5 text-vault" />
              Ahorro congelado familiar (fijo)
            </span>
            <span className="currency-value font-bold text-vault">
              {formatCurrency(frozenFamilyAmount)}
            </span>
          </div>

          <div
            className={`rounded-xl border p-3 text-xs ${
              preview.exceedsIncome
                ? "border-danger/40 bg-danger/10 text-danger"
                : preview.isIncreasing
                  ? "border-vault/40 bg-vault/10 text-ink"
                  : "border-surface-border bg-canvas text-ink"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-ink-muted">Total compromisos + congelado</span>
              <span className="currency-value font-bold text-vault">
                {formatCurrency(preview.totalCommitted)}
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between">
              <span className="text-ink-muted">Nueva liquidez operable mensual</span>
              <span
                className={`currency-value font-bold ${
                  preview.exceedsIncome ? "text-danger" : "text-brand"
                }`}
              >
                {formatCurrency(preview.nextOperable)}
              </span>
            </div>
            {preview.isIncreasing && !preview.exceedsIncome ? (
              <p className="mt-2 flex items-center gap-1.5 text-[11px] text-vault">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                Aumentar compromisos reducirá tu límite diario seguro (Burn Rate).
              </p>
            ) : null}
          </div>

          {hasPinConfigured ? (
            <Input
              id="commitments-pin"
              label="PIN de seguridad (4 dígitos)"
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ""))}
              placeholder="••••"
              required
            />
          ) : null}

          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-surface-border bg-canvas p-3 text-xs text-ink">
            <input
              type="checkbox"
              checked={confirmImpact}
              onChange={(e) => setConfirmImpact(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-brand"
            />
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 shrink-0 text-brand" />
              Confirmo que este ajuste modifica mi liquidez operable mensual.
            </span>
          </label>

          <div className="mt-1 flex items-center justify-end gap-2">
            <Button variant="secondary" onClick={onClose} disabled={submitting}>
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={submitting || preview.exceedsIncome}
            >
              {submitting ? "Guardando..." : "Guardar compromisos"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
