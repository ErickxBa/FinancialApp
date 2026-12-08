"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Receipt, ScanText, X } from "lucide-react";
import { Button } from "@/shared/components/ui/Button";
import { Input } from "@/shared/components/ui/Input";
import { formatCurrency } from "@/shared/utils/currency";
import { useQuickExpense } from "@/features/transactions/hooks/useQuickExpenseContext";
import { quickExpenseFormSchema } from "@/features/transactions/types";

export function FastExpenseModal() {
  const {
    isModalOpen,
    prefill,
    closeModal,
    openScanner,
    accounts,
    categories,
    submitExpense,
  } = useQuickExpense();

  const expenseCategories = categories.filter(
    (c) =>
      c.bucketType === "ESSENTIAL" ||
      c.bucketType === "LIFESTYLE" ||
      c.bucketType === "FIXED"
  );
  const operableAccounts = accounts.filter(
    (a) =>
      a.accountType === "CHECKING" ||
      a.accountType === "CASH" ||
      a.accountType === "DIGITAL_WALLET"
  );
  const selectableAccounts =
    operableAccounts.length > 0 ? operableAccounts : accounts;

  const [amountRaw, setAmountRaw] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [accountId, setAccountId] = useState("");
  const [notes, setNotes] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isModalOpen) {
      return;
    }
    setAmountRaw(
      prefill?.amount !== undefined ? prefill.amount.toFixed(2) : ""
    );
    setNotes(prefill?.notes ?? "");
    setErrorMessage(null);
    setCategoryId(
      expenseCategories[0]?.id ?? categories[0]?.id ?? ""
    );
    setAccountId(selectableAccounts[0]?.id ?? "");
  }, [isModalOpen, prefill, categories, accounts]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!isModalOpen) {
    return null;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const parsed = quickExpenseFormSchema.safeParse({
      amount: amountRaw,
      categoryId,
      accountId,
      notes,
    });

    if (!parsed.success) {
      setErrorMessage(
        parsed.error.issues[0]?.message ?? "Revisa los datos del gasto."
      );
      return;
    }

    setSubmitting(true);
    try {
      const selectedCategory = categories.find(
        (c) => c.id === parsed.data.categoryId
      );
      await submitExpense(
        {
          ...parsed.data,
          description: parsed.data.notes || selectedCategory?.name || "Gasto rápido",
        },
        parsed.data.notes || selectedCategory?.name
      );
      closeModal();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "No se pudo registrar el gasto."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fast-expense-title"
    >
      <div className="w-full max-w-md rounded-t-3xl border border-surface-border bg-surface p-6 shadow-xl sm:rounded-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Receipt className="h-5 w-5 text-danger" />
            <h2
              id="fast-expense-title"
              className="text-base font-bold text-ink"
            >
              Gasto rápido
            </h2>
          </div>
          <button
            type="button"
            onClick={closeModal}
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
            id="quick-expense-amount"
            label="Monto ($)"
            type="number"
            step="0.01"
            min="0.01"
            placeholder="0.00"
            value={amountRaw}
            onChange={(e) => setAmountRaw(e.target.value)}
            className="tabular-nums text-lg font-bold"
            autoFocus
            required
          />

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="quick-expense-category"
              className="text-xs font-medium uppercase tracking-wide text-ink-muted"
            >
              Categoría
            </label>
            <select
              id="quick-expense-category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="h-11 w-full rounded-xl border border-surface-border bg-canvas px-3.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
            >
              {(expenseCategories.length > 0 ? expenseCategories : categories).map(
                (cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                )
              )}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="quick-expense-account"
              className="text-xs font-medium uppercase tracking-wide text-ink-muted"
            >
              Cuenta de pago
            </label>
            <select
              id="quick-expense-account"
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              className="h-11 w-full rounded-xl border border-surface-border bg-canvas px-3.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
            >
              {selectableAccounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name} ({acc.institution}) — {formatCurrency(acc.balance)}
                </option>
              ))}
            </select>
          </div>

          <Input
            id="quick-expense-notes"
            label="Nota (opcional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Ej. Almuerzo ejecutivo o farmacia"
          />

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                closeModal();
                openScanner();
              }}
              disabled={submitting}
            >
              <ScanText className="h-4 w-4 text-brand" />
              Escanear recibo
            </Button>

            <div className="flex items-center gap-2">
              <Button variant="secondary" onClick={closeModal} disabled={submitting}>
                Cancelar
              </Button>
              <Button type="submit" variant="danger" disabled={submitting}>
                {submitting ? "Registrando..." : "Registrar gasto"}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
