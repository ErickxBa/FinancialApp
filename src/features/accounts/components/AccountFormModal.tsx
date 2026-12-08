"use client";

import { useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { Button } from "@/shared/components/ui/Button";
import { Input } from "@/shared/components/ui/Input";
import {
  ACCOUNT_TYPE_LABELS,
  ACCOUNT_TYPE_VALUES,
  DEFAULT_INTERBANK_FEE,
  INSTITUTION_PRESETS,
  accountFormSchema,
  type Account,
  type AccountFormInput,
  type AccountType,
} from "@/features/accounts/types";

interface AccountFormModalProps {
  initialAccount: Account | null;
  onClose: () => void;
  onSave: (input: AccountFormInput) => Promise<void>;
}

export function AccountFormModal({
  initialAccount,
  onClose,
  onSave,
}: AccountFormModalProps) {
  const isEditing = initialAccount !== null;
  const [name, setName] = useState(initialAccount?.name ?? "");
  const [accountType, setAccountType] = useState<AccountType>(
    initialAccount?.accountType ?? "CHECKING"
  );
  const [institution, setInstitution] = useState(
    initialAccount?.institution ?? "Banco Pichincha"
  );
  const [balance, setBalance] = useState(
    initialAccount ? initialAccount.balance.toFixed(2) : "0.00"
  );
  const [interbankFee, setInterbankFee] = useState(
    initialAccount
      ? initialAccount.interbankFee.toFixed(2)
      : DEFAULT_INTERBANK_FEE.toFixed(2)
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function applyPreset(
    presetLabel: string,
    defaultType: AccountType,
    defaultFee: number
  ) {
    setInstitution(presetLabel);
    setAccountType(defaultType);
    setInterbankFee(defaultFee.toFixed(2));
    if (!name.trim()) {
      setName(presetLabel);
    }
  }

  function handleTypeChange(nextType: AccountType) {
    setAccountType(nextType);
    if (nextType === "CASH" || nextType === "DIGITAL_WALLET") {
      setInterbankFee("0.00");
    } else if (nextType === "CHECKING" && Number(interbankFee) === 0) {
      setInterbankFee(DEFAULT_INTERBANK_FEE.toFixed(2));
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const parsed = accountFormSchema.safeParse({
      name,
      accountType,
      institution,
      balance,
      interbankFee,
    });

    if (!parsed.success) {
      setErrorMessage(
        parsed.error.issues[0]?.message ?? "Revisa los datos ingresados."
      );
      return;
    }

    setSubmitting(true);
    try {
      await onSave(parsed.data);
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "No se pudo guardar la cuenta."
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
      aria-labelledby="account-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-surface-border bg-surface p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="account-modal-title" className="text-base font-bold text-ink">
            {isEditing ? "Editar cuenta" : "Nueva cuenta"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="rounded-lg p-1.5 text-ink-muted hover:bg-canvas hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-4">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-ink-muted">
            Accesos rápidos de institución
          </p>
          <div className="flex flex-wrap gap-2">
            {INSTITUTION_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() =>
                  applyPreset(
                    preset.label,
                    preset.defaultType,
                    preset.defaultFee
                  )
                }
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                  institution === preset.label
                    ? "border-brand bg-brand/15 text-brand"
                    : "border-surface-border bg-canvas text-ink-muted hover:text-ink"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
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
            id="account-name"
            label="Nombre de la cuenta"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ej. Cuenta Sueldo Pichincha"
            required
          />

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="account-type"
              className="text-xs font-medium uppercase tracking-wide text-ink-muted"
            >
              Tipo de cuenta
            </label>
            <select
              id="account-type"
              value={accountType}
              onChange={(e) => handleTypeChange(e.target.value as AccountType)}
              className="h-11 w-full rounded-xl border border-surface-border bg-canvas px-3.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
            >
              {ACCOUNT_TYPE_VALUES.map((value) => (
                <option key={value} value={value}>
                  {ACCOUNT_TYPE_LABELS[value]}
                </option>
              ))}
            </select>
          </div>

          <Input
            id="account-institution"
            label="Institución o medio"
            value={institution}
            onChange={(e) => setInstitution(e.target.value)}
            placeholder="Ej. Banco Pichincha, Deuna!, Efectivo"
            required
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              id="account-balance"
              label="Saldo ($)"
              type="number"
              step="0.01"
              value={balance}
              onChange={(e) => setBalance(e.target.value)}
              className="tabular-nums"
              required
            />

            <Input
              id="account-fee"
              label="Comisión interbancaria ($)"
              type="number"
              step="0.01"
              min="0"
              value={interbankFee}
              onChange={(e) => setInterbankFee(e.target.value)}
              className="tabular-nums"
              required
            />
          </div>

          <div className="mt-2 flex items-center justify-end gap-2">
            <Button variant="secondary" onClick={onClose} disabled={submitting}>
              Cancelar
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting
                ? "Guardando..."
                : isEditing
                  ? "Guardar cambios"
                  : "Crear cuenta"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
