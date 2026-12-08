"use client";

import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Flame,
  Lock,
  Plus,
  ScanText,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { Button } from "@/shared/components/ui/Button";
import { Card } from "@/shared/components/ui/Card";
import { usePrivacyMode } from "@/shared/hooks/usePrivacyMode";
import { clamp } from "@/shared/utils/math";
import { useBudgetDashboard } from "@/features/budget/hooks/useBudgetDashboard";
import { RecurringRemindersSection } from "@/features/budget/components/RecurringRemindersSection";
import { useQuickExpense } from "@/features/transactions/hooks/useQuickExpenseContext";
import { QuickShortcutsGrid } from "@/features/transactions/components/QuickShortcutsGrid";
import type { BurnRateHealthStatus } from "@/features/budget/types";

interface BudgetDashboardProps {
  userId: string;
  supabaseConfigured: boolean;
}

function getHealthBadgeClasses(status: BurnRateHealthStatus): string {
  switch (status) {
    case "UNDER_PACE":
      return "bg-growth/15 text-growth";
    case "ON_TRACK":
      return "bg-brand/15 text-brand";
    case "FAST_BURN":
      return "bg-vault/15 text-vault";
    case "OVER_BUDGET":
    default:
      return "bg-danger/15 text-danger";
  }
}

export function BudgetDashboard({
  userId,
  supabaseConfigured,
}: BudgetDashboardProps) {
  const { openModal, openScanner } = useQuickExpense();
  const { formatMoney } = usePrivacyMode();
  const {
    loading,
    errorMessage,
    summary,
    burnRate,
    categoryProgress,
    categories,
    accounts,
    transactions,
    shortcuts,
    triggerShortcut,
    createShortcut,
    deleteShortcut,
  } = useBudgetDashboard(userId, supabaseConfigured);

  const recentExpenses = transactions
    .filter((tx) => tx.transactionType === "EXPENSE")
    .slice(0, 6);

  const categoryNameById = new Map(categories.map((c) => [c.id, c.name]));
  const accountNameById = new Map(accounts.map((a) => [a.id, a.name]));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-ink md:text-2xl">
            Presupuesto base cero y ritmo diario
          </h1>
          <p className="text-sm text-ink-muted">
            Control mensual de liquidez operable, asignaciones fijas y atajos de gasto en 1 clic.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="danger" onClick={() => openModal()}>
            <Plus className="h-4 w-4" />
            Gasto rápido
          </Button>
          <Button variant="secondary" onClick={openScanner}>
            <ScanText className="h-4 w-4 text-brand" />
            Escanear recibo
          </Button>
          <Link
            href="/accounts"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-surface-border bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:bg-canvas"
          >
            <span>Cuentas</span>
            <ArrowRight className="h-4 w-4 text-brand" />
          </Link>
          <Link
            href="/loans"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-surface-border bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:bg-canvas"
          >
            <span>Préstamos</span>
            <ArrowRight className="h-4 w-4 text-vault" />
          </Link>
        </div>
      </div>

      {!supabaseConfigured ? (
        <Card className="border-vault/40 bg-vault/10">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-vault" />
            <p className="text-xs text-ink">
              <span className="font-semibold">Modo vista previa local:</span>{" "}
              estás operando con persistencia local. Configura Supabase en{" "}
              <code className="font-mono font-semibold">.env.local</code>{" "}
              cuando desees sincronizar en la nube.
            </p>
          </div>
        </Card>
      ) : null}

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-xs font-medium text-danger"
        >
          {errorMessage}
        </div>
      ) : null}

      {/* Hero Zero-Based Allocation Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-ink-muted">
              Liquidez operable restante
            </span>
            <ShieldCheck className="h-4 w-4 text-brand" />
          </div>
          <p
            className={`tabular-nums mt-2 text-2xl font-bold ${
              summary.remainingOperableBalance > 0 ? "text-brand" : "text-danger"
            }`}
          >
            {formatMoney(summary.remainingOperableBalance)}
          </p>
          <p className="tabular-nums mt-1 text-xs text-ink-muted">
            Base {formatMoney(summary.operableBudgetBase)} · Gastado{" "}
            {formatMoney(summary.operableSpent)}
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-ink-muted">
              Ingreso mensual
            </span>
            <Wallet className="h-4 w-4 text-ink-muted" />
          </div>
          <p className="tabular-nums mt-2 text-2xl font-bold text-ink">
            {formatMoney(summary.monthlyIncome)}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            Acreditación día 1 de cada mes
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-ink-muted">
              Bóveda de inversión
            </span>
            <TrendingUp className="h-4 w-4 text-growth" />
          </div>
          <p className="tabular-nums mt-2 text-2xl font-bold text-growth">
            {formatMoney(summary.investmentAllocation)}
          </p>
          <p className="tabular-nums mt-1 text-xs text-ink-muted">
            {formatMoney(80)} emergencia + {formatMoney(120)} crecimiento
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-ink-muted">
              Compromisos y congelado
            </span>
            <Lock className="h-4 w-4 text-vault" />
          </div>
          <p className="tabular-nums mt-2 text-2xl font-bold text-vault">
            {formatMoney(summary.committedOutflows)}
          </p>
          <p className="tabular-nums mt-1 text-xs text-ink-muted">
            {formatMoney(60)} servicios + {formatMoney(15)} suscripciones + {formatMoney(10)} familiar
          </p>
        </Card>
      </div>

      {/* Dynamic Daily Burn Rate Widget */}
      <Card>
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="flex items-center gap-2">
              <Flame className="h-5 w-5 text-brand" />
              <h2 className="text-sm font-bold text-ink">
                Ritmo diario de gasto (Burn Rate)
              </h2>
              <span
                className={`rounded-lg px-2.5 py-0.5 text-[11px] font-semibold ${getHealthBadgeClasses(
                  burnRate.healthStatus
                )}`}
              >
                {burnRate.healthLabel}
              </span>
            </div>
            <p className="tabular-nums mt-1 text-xs text-ink-muted">
              Día {burnRate.currentDayOfMonth} de {burnRate.totalDaysInMonth} ·{" "}
              {burnRate.remainingDaysInMonth} días restantes en el mes
            </p>
          </div>

          <div className="flex items-baseline gap-2">
            <span className="tabular-nums text-3xl font-extrabold text-brand">
              {formatMoney(burnRate.dailySafeLimit)}
            </span>
            <span className="text-xs font-medium text-ink-muted">/ día seguro</span>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="text-ink-muted">Avance del mes</span>
              <span className="tabular-nums font-semibold text-ink">
                {burnRate.monthElapsedPercent.toFixed(1)}%
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-canvas">
              <div
                className="h-full rounded-full bg-ink-muted/60 transition-all"
                style={{ width: `${clamp(burnRate.monthElapsedPercent, 0, 100)}%` }}
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="text-ink-muted">Presupuesto operable consumido</span>
              <span className="tabular-nums font-semibold text-ink">
                {burnRate.budgetSpentPercent.toFixed(1)}% (ratio{" "}
                {burnRate.paceRatio.toFixed(2)}x)
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-canvas">
              <div
                className={`h-full rounded-full transition-all ${
                  burnRate.healthStatus === "OVER_BUDGET"
                    ? "bg-danger"
                    : burnRate.healthStatus === "FAST_BURN"
                      ? "bg-vault"
                      : "bg-growth"
                }`}
                style={{ width: `${clamp(burnRate.budgetSpentPercent, 0, 100)}%` }}
              />
            </div>
          </div>
        </div>

        <p className="tabular-nums mt-3 text-[11px] text-ink-muted">
          Referencia base inicial: {formatMoney(burnRate.baselineDailyLimit)}/día.
          Si gastas menos hoy, tu límite seguro de mañana aumenta automáticamente.
        </p>
      </Card>

      {/* Customizable 1-Click Quick Shortcuts */}
      <QuickShortcutsGrid
        shortcuts={shortcuts}
        categories={categories}
        accounts={accounts}
        onTriggerShortcut={triggerShortcut}
        onCreateShortcut={createShortcut}
        onDeleteShortcut={deleteShortcut}
      />

      {/* Recurring Fixed Payment Reminders */}
      <RecurringRemindersSection
        userId={userId}
        supabaseConfigured={supabaseConfigured}
        categories={categories}
        accounts={accounts}
      />

      {/* Category Progress & Recent Monthly Expenses */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <div className="mb-4 flex items-center gap-2">
            <Activity className="h-4 w-4 text-brand" />
            <h2 className="text-sm font-bold text-ink">
              Progreso por categoría del mes
            </h2>
          </div>

          {loading ? (
            <p className="text-xs text-ink-muted">Cargando categorías...</p>
          ) : (
            <div className="flex flex-col gap-4">
              {categoryProgress.map((item) => (
                <div key={item.category.id}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-semibold text-ink">
                      {item.category.name}
                    </span>
                    <span
                      className={`tabular-nums font-semibold ${
                        item.isOverBudget ? "text-danger" : "text-ink-muted"
                      }`}
                    >
                      {formatMoney(item.spent)} /{" "}
                      {formatMoney(item.category.monthlyBudget)}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-canvas">
                    <div
                      className={`h-full rounded-full transition-all ${
                        item.isOverBudget ? "bg-danger" : "bg-brand"
                      }`}
                      style={{ width: `${clamp(item.percentUsed, 0, 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <h2 className="mb-4 text-sm font-bold text-ink">
            Gastos recientes del mes
          </h2>

          {recentExpenses.length === 0 ? (
            <p className="rounded-xl border border-dashed border-surface-border bg-canvas p-4 text-center text-xs text-ink-muted">
              Aún no hay gastos registrados este mes. Usa un atajo o el botón{" "}
              <span className="font-semibold text-ink">+</span>.
            </p>
          ) : (
            <div className="divide-y divide-surface-border">
              {recentExpenses.map((tx) => {
                const catName = tx.categoryId
                  ? categoryNameById.get(tx.categoryId) ?? "General"
                  : "General";
                const accName = accountNameById.get(tx.accountId) ?? "Cuenta";

                return (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between gap-3 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-ink">
                        {tx.description}
                      </p>
                      <p className="truncate text-[11px] text-ink-muted">
                        {catName} · {accName}
                      </p>
                    </div>
                    <span className="tabular-nums shrink-0 font-bold text-danger">
                      -{formatMoney(tx.amount)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
