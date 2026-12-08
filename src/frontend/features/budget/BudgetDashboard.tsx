"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Flame,
  Lock,
  Pencil,
  Plus,
  ScanText,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { Button } from "@frontend/components/ui/Button";
import { Card } from "@frontend/components/ui/Card";
import { EditCommitmentsModal } from "@frontend/features/budget/EditCommitmentsModal";
import { RecurringRemindersSection } from "@frontend/features/budget/RecurringRemindersSection";
import { QuickShortcutsGrid } from "@frontend/features/transactions/QuickShortcutsGrid";
import { useBudgetDashboard } from "@frontend/hooks/useBudgetDashboard";
import { usePrivacyMode } from "@frontend/providers/PrivacyProvider";
import { useQuickExpense } from "@frontend/providers/QuickExpenseProvider";
import { DEFAULT_BUDGET_NUMBERS } from "@shared/constants/finance.constants";
import type { BurnRateHealthStatus } from "@shared/types";
import { clamp } from "@shared/utils/math";

interface BudgetDashboardProps {
  userId: string;
  supabaseConfigured: boolean;
}

function getHealthBadgeClasses(status: BurnRateHealthStatus): string {
  switch (status) {
    case "UNDER_PACE":
      return "badge-growth";
    case "ON_TRACK":
      return "badge-brand";
    case "FAST_BURN":
      return "badge-vault";
    case "OVER_BUDGET":
    default:
      return "badge-danger";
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
    updateCommitments,
  } = useBudgetDashboard(userId, supabaseConfigured);

  const [editCommitmentsOpen, setEditCommitmentsOpen] = useState(false);

  const fixedCategories = categories.filter((c) => c.bucketType === "FIXED");
  const utilitiesBudget =
    fixedCategories.find((c) => c.name.toLowerCase().includes("servicio"))
      ?.monthlyBudget ??
    fixedCategories[0]?.monthlyBudget ??
    DEFAULT_BUDGET_NUMBERS.utilitiesFixed;
  const subscriptionsBudget =
    fixedCategories.find((c) => c.name.toLowerCase().includes("suscrip"))
      ?.monthlyBudget ??
    fixedCategories[1]?.monthlyBudget ??
    DEFAULT_BUDGET_NUMBERS.subscriptionsFixed;
  const frozenBudget =
    categories.find((c) => c.bucketType === "FROZEN")?.monthlyBudget ??
    DEFAULT_BUDGET_NUMBERS.frozenFamily;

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
          <Link href="/accounts" className="btn-secondary h-10 rounded-xl px-4 text-sm">
            <span>Cuentas</span>
            <ArrowRight className="h-4 w-4 text-brand" />
          </Link>
          <Link href="/loans" className="btn-secondary h-10 rounded-xl px-4 text-sm">
            <span>Préstamos</span>
            <ArrowRight className="h-4 w-4 text-vault" />
          </Link>
        </div>
      </div>

      {!supabaseConfigured ? (
        <Card className="app-card-alert">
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-ink-muted">
              Liquidez operable restante
            </span>
            <ShieldCheck className="h-4 w-4 text-brand" />
          </div>
          <p
            className={`currency-value mt-2 text-2xl ${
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
          <p className="currency-value mt-2 text-2xl text-ink">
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
          <p className="currency-value mt-2 text-2xl text-growth">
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
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setEditCommitmentsOpen(true)}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-semibold text-brand hover:bg-brand/10"
                title="Editar servicios y suscripciones"
              >
                <Pencil className="h-3 w-3" />
                Editar
              </button>
              <Lock className="h-4 w-4 text-vault" />
            </div>
          </div>
          <p className="currency-value mt-2 text-2xl text-vault">
            {formatMoney(summary.committedOutflows)}
          </p>
          <p className="tabular-nums mt-1 text-xs text-ink-muted">
            {formatMoney(utilitiesBudget)} servicios +{" "}
            {formatMoney(subscriptionsBudget)} suscripciones +{" "}
            {formatMoney(frozenBudget)} familiar
          </p>
        </Card>
      </div>

      <Card>
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="flex items-center gap-2">
              <Flame className="h-5 w-5 text-brand" />
              <h2 className="text-sm font-bold text-ink">
                Ritmo diario de gasto (Burn Rate)
              </h2>
              <span className={getHealthBadgeClasses(burnRate.healthStatus)}>
                {burnRate.healthLabel}
              </span>
            </div>
            <p className="tabular-nums mt-1 text-xs text-ink-muted">
              Día {burnRate.currentDayOfMonth} de {burnRate.totalDaysInMonth} ·{" "}
              {burnRate.remainingDaysInMonth} días restantes en el mes
            </p>
          </div>

          <div className="flex items-baseline gap-2">
            <span className="currency-value text-3xl font-extrabold text-brand">
              {formatMoney(burnRate.dailySafeLimit)}
            </span>
            <span className="text-xs font-medium text-ink-muted">
              / día seguro
            </span>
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
                style={{
                  width: `${clamp(burnRate.monthElapsedPercent, 0, 100)}%`,
                }}
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="text-ink-muted">
                Presupuesto operable consumido
              </span>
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
                style={{
                  width: `${clamp(burnRate.budgetSpentPercent, 0, 100)}%`,
                }}
              />
            </div>
          </div>
        </div>

        <p className="tabular-nums mt-3 text-[11px] text-ink-muted">
          Referencia base inicial: {formatMoney(burnRate.baselineDailyLimit)}
          /día. Si gastas menos hoy, tu límite seguro de mañana aumenta automáticamente.
        </p>
      </Card>

      <QuickShortcutsGrid
        shortcuts={shortcuts}
        categories={categories}
        accounts={accounts}
        onTriggerShortcut={triggerShortcut}
        onCreateShortcut={createShortcut}
        onDeleteShortcut={deleteShortcut}
      />

      <RecurringRemindersSection
        userId={userId}
        supabaseConfigured={supabaseConfigured}
        categories={categories}
        accounts={accounts}
      />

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
                    <span className="currency-value shrink-0 text-danger">
                      -{formatMoney(tx.amount)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {editCommitmentsOpen ? (
        <EditCommitmentsModal
          userId={userId}
          monthlyIncome={summary.monthlyIncome}
          investmentAllocation={summary.investmentAllocation}
          frozenFamilyAmount={frozenBudget}
          initialUtilities={utilitiesBudget}
          initialSubscriptions={subscriptionsBudget}
          onClose={() => setEditCommitmentsOpen(false)}
          onSave={updateCommitments}
        />
      ) : null}
    </div>
  );
}
