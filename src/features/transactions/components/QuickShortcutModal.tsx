"use client";

import { useState, type FormEvent } from "react";
import { X, Zap } from "lucide-react";
import { Button } from "@/shared/components/ui/Button";
import { Input } from "@/shared/components/ui/Input";
import type { Account } from "@/features/accounts/types";
import type { BudgetCategory } from "@/features/budget/types";
import { ShortcutIcon } from "@/features/transactions/components/ShortcutIcon";
import {
  SHORTCUT_ICON_LABELS,
  SHORTCUT_ICON_VALUES,
  quickShortcutFormSchema,
  type QuickShortcutFormInput,
  type ShortcutIconName,
} from "@/features/transactions/types";

interface QuickShortcutModalProps {
  categories: readonly BudgetCategory[];
  accounts: readonly Account[];
  onClose: () => void;
  onSave: (input: QuickShortcutFormInput) => Promise<void>;
}

export function QuickShortcutModal({
  categories,
  accounts,
  onClose,
  onSave,
}: QuickShortcutModalProps) {
  const expenseCategories = categories.filter(
    (c) =>
      c.bucketType === "ESSENTIAL" ||
      c.bucketType === "LIFESTYLE" ||
      c.bucketType === "FIXED"
  );
  const selectableCategories =
    expenseCategories.length > 0 ? expenseCategories : categories;

  const [label, setLabel] = useState("");
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState(
    selectableCategories[0]?.id ?? ""
  );
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? "");
  const [icon, setIcon] = useState<ShortcutIconName>("zap");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const parsed = quickShortcutFormSchema.safeParse({
      label,
      amount,
      categoryId,
      accountId,
      icon,
    });

    if (!parsed.success) {
      setErrorMessage(
        parsed.error.issues[0]?.message ?? "Revisa los datos del atajo."
      );
      return;
    }

    setSubmitting(true);
    try {
      await onSave(parsed.data);
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "No se pudo guardar el atajo."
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
      aria-labelledby="shortcut-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-surface-border bg-surface p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-brand" />
            <h2
              id="shortcut-modal-title"
              className="text-base font-bold text-ink"
            >
              Nuevo atajo rápido (1 clic)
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
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <Input
                id="shortcut-label"
                label="Etiqueta"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Ej. Bus, Snack, Farmacia"
                required
              />
            </div>

            <Input
              id="shortcut-amount"
              label="Monto ($)"
              type="number"
              step="0.01"
              min="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.45"
              className="tabular-nums"
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="shortcut-category"
              className="text-xs font-medium uppercase tracking-wide text-ink-muted"
            >
              Categoría
            </label>
            <select
              id="shortcut-category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="h-11 w-full rounded-xl border border-surface-border bg-canvas px-3.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
            >
              {selectableCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="shortcut-account"
              className="text-xs font-medium uppercase tracking-wide text-ink-muted"
            >
              Cuenta predeterminada
            </label>
            <select
              id="shortcut-account"
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              className="h-11 w-full rounded-xl border border-surface-border bg-canvas px-3.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
            >
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name} ({acc.institution})
                </option>
              ))}
            </select>
          </div>

          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-ink-muted">
              Ícono
            </p>
            <div className="grid grid-cols-4 gap-2">
              {SHORTCUT_ICON_VALUES.map((iconOption) => {
                const selected = icon === iconOption;
                return (
                  <button
                    key={iconOption}
                    type="button"
                    onClick={() => setIcon(iconOption)}
                    className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2 text-[11px] font-medium transition-colors ${
                      selected
                        ? "border-brand bg-brand/15 text-brand"
                        : "border-surface-border bg-canvas text-ink-muted hover:text-ink"
                    }`}
                  >
                    <ShortcutIcon icon={iconOption} className="h-4 w-4" />
                    <span className="truncate max-w-full">
                      {SHORTCUT_ICON_LABELS[iconOption]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-2 flex items-center justify-end gap-2">
            <Button variant="secondary" onClick={onClose} disabled={submitting}>
              Cancelar
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Guardando..." : "Crear atajo"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
