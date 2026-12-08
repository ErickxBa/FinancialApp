"use client";

import { useMemo, useState, type FormEvent } from "react";
import { TrendingUp, X } from "lucide-react";
import { Button } from "@/shared/components/ui/Button";
import { Input } from "@/shared/components/ui/Input";
import type { Account } from "@/features/accounts/types";
import { formatCurrency } from "@/shared/utils/currency";
import { calculateProjectedReturn } from "@/features/investments/utils/investmentMath";
import {
  INSTRUMENT_TYPE_LABELS,
  INSTRUMENT_TYPE_VALUES,
  INVESTMENT_STATUS_LABELS,
  INVESTMENT_STATUS_VALUES,
  investmentFormSchema,
  type InstrumentType,
  type InvestmentFormInput,
  type InvestmentInstrument,
  type InvestmentStatus,
} from "@/features/investments/types";

interface InvestmentFormModalProps {
  initialInvestment: InvestmentInstrument | null;
  accounts: readonly Account[];
  onClose: () => void;
  onSave: (input: InvestmentFormInput) => Promise<void>;
}

export function InvestmentFormModal({
  initialInvestment,
  accounts,
  onClose,
  onSave,
}: InvestmentFormModalProps) {
  const isEditing = initialInvestment !== null;
  const todayIso = new Date().toISOString().slice(0, 10);

  const [name, setName] = useState(initialInvestment?.name ?? "");
  const [instrumentType, setInstrumentType] = useState<InstrumentType>(
    initialInvestment?.instrumentType ?? "FIXED_TERM"
  );
  const [accountId, setAccountId] = useState<string>(
    initialInvestment?.accountId ?? ""
  );
  const [principalInvested, setPrincipalInvested] = useState(
    initialInvestment
      ? initialInvestment.principalInvested.toFixed(2)
      : "120.00"
  );
  const [annualYieldRate, setAnnualYieldRate] = useState(
    initialInvestment ? initialInvestment.annualYieldRate.toFixed(2) : "7.50"
  );
  const [startDate, setStartDate] = useState(
    initialInvestment?.startDate ?? todayIso
  );
  const [maturityDate, setMaturityDate] = useState(
    initialInvestment?.maturityDate ?? ""
  );
  const [status, setStatus] = useState<InvestmentStatus>(
    initialInvestment?.status ?? "ACTIVE"
  );
  const [notes, setNotes] = useState(initialInvestment?.notes ?? "");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const previewReturn = useMemo(() => {
    const p = Number(principalInvested);
    const r = Number(annualYieldRate);
    if (!Number.isFinite(p) || !Number.isFinite(r) || p < 0 || r < 0) {
      return 0;
    }
    return calculateProjectedReturn(
      p,
      r,
      startDate,
      maturityDate.trim() ? maturityDate : null
    );
  }, [annualYieldRate, maturityDate, principalInvested, startDate]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const parsed = investmentFormSchema.safeParse({
      name,
      instrumentType,
      accountId: accountId ? accountId : null,
      principalInvested,
      annualYieldRate,
      startDate,
      maturityDate,
      status,
      notes,
    });

    if (!parsed.success) {
      setErrorMessage(
        parsed.error.issues[0]?.message ??
          "Revisa los datos del instrumento de inversión."
      );
      return;
    }

    setSubmitting(true);
    try {
      await onSave(parsed.data);
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "No se pudo guardar el instrumento."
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
      aria-labelledby="investment-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-surface-border bg-surface p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-growth" />
            <h2
              id="investment-modal-title"
              className="text-base font-bold text-ink"
            >
              {isEditing
                ? "Editar instrumento de inversión"
                : "Nuevo instrumento de inversión"}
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
            id="inv-name"
            label="Nombre del instrumento"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ej. Póliza Pichincha 360 días o ETF S&P 500"
            required
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="inv-type"
                className="text-xs font-medium uppercase tracking-wide text-ink-muted"
              >
                Tipo de instrumento
              </label>
              <select
                id="inv-type"
                value={instrumentType}
                onChange={(e) =>
                  setInstrumentType(e.target.value as InstrumentType)
                }
                className="h-11 w-full rounded-xl border border-surface-border bg-canvas px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
              >
                {INSTRUMENT_TYPE_VALUES.map((value) => (
                  <option key={value} value={value}>
                    {INSTRUMENT_TYPE_LABELS[value]}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="inv-status"
                className="text-xs font-medium uppercase tracking-wide text-ink-muted"
              >
                Estado
              </label>
              <select
                id="inv-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as InvestmentStatus)}
                className="h-11 w-full rounded-xl border border-surface-border bg-canvas px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
              >
                {INVESTMENT_STATUS_VALUES.map((value) => (
                  <option key={value} value={value}>
                    {INVESTMENT_STATUS_LABELS[value]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              id="inv-principal"
              label="Capital invertido ($)"
              type="number"
              step="0.01"
              min="0"
              value={principalInvested}
              onChange={(e) => setPrincipalInvested(e.target.value)}
              className="tabular-nums"
              required
            />

            <Input
              id="inv-yield"
              label="Rendimiento anual (%)"
              type="number"
              step="0.01"
              min="0"
              max="99.99"
              value={annualYieldRate}
              onChange={(e) => setAnnualYieldRate(e.target.value)}
              className="tabular-nums"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              id="inv-start"
              label="Fecha de inicio"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              required
            />

            <Input
              id="inv-maturity"
              label="Vencimiento (opcional)"
              type="date"
              value={maturityDate}
              onChange={(e) => setMaturityDate(e.target.value)}
            />
          </div>

          {accounts.length > 0 ? (
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="inv-account"
                className="text-xs font-medium uppercase tracking-wide text-ink-muted"
              >
                Cuenta vinculada (opcional)
              </label>
              <select
                id="inv-account"
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                className="h-11 w-full rounded-xl border border-surface-border bg-canvas px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
              >
                <option value="">Sin cuenta vinculada</option>
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name} ({acc.institution})
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <Input
            id="inv-notes"
            label="Notas (opcional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Ej. Reinversión automática al vencimiento"
          />

          <div className="flex items-center justify-between rounded-xl border border-growth/30 bg-growth/10 px-3.5 py-2.5 text-xs">
            <span className="font-medium text-ink">
              {maturityDate
                ? "Rendimiento proyectado al vencimiento"
                : "Rendimiento proyectado (12 meses)"}
            </span>
            <span className="tabular-nums font-bold text-growth">
              +{formatCurrency(previewReturn)}
            </span>
          </div>

          <div className="mt-1 flex items-center justify-end gap-2">
            <Button variant="secondary" onClick={onClose} disabled={submitting}>
              Cancelar
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting
                ? "Guardando..."
                : isEditing
                  ? "Guardar cambios"
                  : "Crear instrumento"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
