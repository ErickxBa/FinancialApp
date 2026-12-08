"use client";

import { RotateCcw, CheckCircle2, X } from "lucide-react";
import { usePrivacyMode } from "@/shared/hooks/usePrivacyMode";
import { useQuickExpense } from "@/features/transactions/hooks/useQuickExpenseContext";

export function UndoToast() {
  const { formatMoney } = usePrivacyMode();
  const {
    activeUndo,
    undoSecondsLeft,
    undoNotice,
    executeUndo,
    dismissUndo,
  } = useQuickExpense();

  if (!activeUndo && !undoNotice) {
    return null;
  }

  return (
    <div className="fixed inset-x-0 bottom-24 z-50 flex justify-center px-4 md:bottom-6">
      {activeUndo ? (
        <div
          role="status"
          aria-live="polite"
          className="flex w-full max-w-md items-center justify-between gap-3 rounded-2xl border border-surface-border bg-surface px-4 py-3 shadow-xl"
        >
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-ink">
              Gasto registrado: {activeUndo.label}
            </p>
            <p className="tabular-nums text-[11px] text-ink-muted">
              Monto: {formatMoney(activeUndo.amount)} · Expira en{" "}
              {undoSecondsLeft}s
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => void executeUndo()}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-brand px-3 text-xs font-bold text-white transition-opacity hover:opacity-90 dark:text-slate-950"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Deshacer
            </button>
            <button
              type="button"
              onClick={dismissUndo}
              aria-label="Cerrar notificación"
              className="rounded-lg p-1 text-ink-muted hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : undoNotice ? (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 rounded-2xl border border-growth/40 bg-surface px-4 py-2.5 text-xs font-semibold text-growth shadow-xl"
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>{undoNotice}</span>
        </div>
      ) : null}
    </div>
  );
}
