"use client";

import { useState } from "react";
import { Plus, Trash2, Zap } from "lucide-react";
import { Card } from "@/shared/components/ui/Card";
import { Button } from "@/shared/components/ui/Button";
import { usePrivacyMode } from "@/shared/hooks/usePrivacyMode";
import type { Account } from "@/features/accounts/types";
import type { BudgetCategory } from "@/features/budget/types";
import { ShortcutIcon } from "@/features/transactions/components/ShortcutIcon";
import { QuickShortcutModal } from "@/features/transactions/components/QuickShortcutModal";
import type {
  QuickShortcut,
  QuickShortcutFormInput,
} from "@/features/transactions/types";

interface QuickShortcutsGridProps {
  shortcuts: readonly QuickShortcut[];
  categories: readonly BudgetCategory[];
  accounts: readonly Account[];
  onTriggerShortcut: (shortcut: QuickShortcut) => Promise<void>;
  onCreateShortcut: (input: QuickShortcutFormInput) => Promise<void>;
  onDeleteShortcut: (shortcutId: string) => Promise<void>;
}

export function QuickShortcutsGrid({
  shortcuts,
  categories,
  accounts,
  onTriggerShortcut,
  onCreateShortcut,
  onDeleteShortcut,
}: QuickShortcutsGridProps) {
  const { formatMoney } = usePrivacyMode();
  const [createOpen, setCreateOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));
  const accountMap = new Map(accounts.map((a) => [a.id, a.name]));

  async function handleRunShortcut(shortcut: QuickShortcut) {
    setErrorMessage(null);
    setBusyId(shortcut.id);
    try {
      await onTriggerShortcut(shortcut);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "No se pudo ejecutar el atajo."
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(shortcutId: string) {
    setErrorMessage(null);
    try {
      await onDeleteShortcut(shortcutId);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "No se pudo eliminar el atajo."
      );
    }
  }

  return (
    <Card>
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Zap className="h-4 w-4 text-brand" />
          <div>
            <h2 className="text-sm font-bold text-ink">
              Atajos rápidos de 1 clic
            </h2>
            <p className="text-xs text-ink-muted">
              Toca un atajo para registrar el gasto al instante (con opción Deshacer de 5s).
            </p>
          </div>
        </div>

        <Button
          variant="secondary"
          size="sm"
          disabled={accounts.length === 0 || categories.length === 0}
          onClick={() => setCreateOpen(true)}
        >
          <Plus className="h-3.5 w-3.5" />
          Nuevo atajo
        </Button>
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="mb-3 rounded-xl border border-danger/40 bg-danger/10 p-2.5 text-xs font-medium text-danger"
        >
          {errorMessage}
        </div>
      ) : null}

      {shortcuts.length === 0 ? (
        <p className="rounded-xl border border-dashed border-surface-border bg-canvas p-4 text-center text-xs text-ink-muted">
          No tienes atajos guardados. Crea uno nuevo para tus gastos frecuentes.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {shortcuts.map((shortcut) => {
            const categoryLabel = shortcut.categoryId
              ? categoryMap.get(shortcut.categoryId) ?? "General"
              : "General";
            const accountLabel = shortcut.accountId
              ? accountMap.get(shortcut.accountId) ?? "Cuenta principal"
              : accounts[0]?.name ?? "Sin cuenta";
            const isBusy = busyId === shortcut.id;

            return (
              <div
                key={shortcut.id}
                className="group flex items-center justify-between gap-2 rounded-xl border border-surface-border bg-canvas p-3 transition-colors hover:border-brand/50"
              >
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleRunShortcut(shortcut)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left disabled:opacity-50"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand/12 text-brand">
                    <ShortcutIcon icon={shortcut.icon} className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-ink">
                      {shortcut.label}
                    </p>
                    <p className="truncate text-[11px] text-ink-muted">
                      {categoryLabel} · {accountLabel}
                    </p>
                  </div>
                  <span className="tabular-nums shrink-0 rounded-lg bg-surface px-2.5 py-1 text-xs font-bold text-danger border border-surface-border">
                    {formatMoney(shortcut.amount)}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleDelete(shortcut.id)}
                  aria-label={`Eliminar atajo ${shortcut.label}`}
                  title="Eliminar atajo"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-danger/10 hover:text-danger"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {createOpen ? (
        <QuickShortcutModal
          categories={categories}
          accounts={accounts}
          onClose={() => setCreateOpen(false)}
          onSave={onCreateShortcut}
        />
      ) : null}
    </Card>
  );
}
