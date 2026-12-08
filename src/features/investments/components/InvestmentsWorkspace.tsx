"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Pencil,
  Plus,
  ShieldAlert,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/shared/components/ui/Button";
import { Card } from "@/shared/components/ui/Card";
import { usePrivacyMode } from "@/shared/hooks/usePrivacyMode";
import { useInvestments } from "@/features/investments/hooks/useInvestments";
import { separateNetWorthBuckets } from "@/features/investments/utils/investmentMath";
import { FrozenVaultSection } from "@/features/investments/components/FrozenVaultSection";
import { InvestmentFormModal } from "@/features/investments/components/InvestmentFormModal";
import { CompoundSimulatorCard } from "@/features/investments/components/CompoundSimulatorCard";
import {
  INSTRUMENT_TYPE_LABELS,
  INVESTMENT_MONTHLY_SPLIT,
  INVESTMENT_STATUS_LABELS,
  type InvestmentFormInput,
  type InvestmentInstrument,
} from "@/features/investments/types";

interface InvestmentsWorkspaceProps {
  userId: string;
  supabaseConfigured: boolean;
}

export function InvestmentsWorkspace({
  userId,
  supabaseConfigured,
}: InvestmentsWorkspaceProps) {
  const { formatMoney } = usePrivacyMode();
  const {
    investments,
    accounts,
    monthlyInvestmentTarget,
    monthlyFrozenTarget,
    loading,
    errorMessage,
    createInvestment,
    updateInvestment,
    deleteInvestment,
  } = useInvestments(userId, supabaseConfigured);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingInvestment, setEditingInvestment] =
    useState<InvestmentInstrument | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const separation = useMemo(
    () => separateNetWorthBuckets(accounts, investments),
    [accounts, investments]
  );

  async function handleSaveInvestment(input: InvestmentFormInput) {
    if (editingInvestment) {
      await updateInvestment(editingInvestment.id, input);
      setFeedbackMessage("Instrumento de inversión actualizado.");
    } else {
      await createInvestment(input);
      setFeedbackMessage("Nuevo instrumento de inversión creado.");
    }
  }

  async function handleDelete(item: InvestmentInstrument) {
    const confirmed = window.confirm(
      `¿Deseas eliminar el instrumento "${item.name}"?`
    );
    if (!confirmed) {
      return;
    }
    await deleteInvestment(item.id);
    setFeedbackMessage("Instrumento eliminado correctamente.");
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-ink md:text-2xl">
            Patrimonio, bóveda congelada e inversiones
          </h1>
          <p className="text-sm text-ink-muted">
            Separación estricta entre liquidez operable, ahorro familiar congelado (0%) e instrumentos de crecimiento.
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingInvestment(null);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Nuevo instrumento
        </Button>
      </div>

      {!supabaseConfigured ? (
        <Card className="border-vault/40 bg-vault/10">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-vault" />
            <p className="text-xs text-ink">
              <span className="font-semibold">Modo vista previa local:</span>{" "}
              los instrumentos se guardan en este navegador hasta que conectes Supabase.
            </p>
          </div>
        </Card>
      ) : null}

      {feedbackMessage ? (
        <div className="flex items-center justify-between rounded-xl border border-growth/40 bg-growth/10 px-4 py-3 text-xs font-medium text-growth">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {feedbackMessage}
          </span>
          <button
            type="button"
            onClick={() => setFeedbackMessage(null)}
            className="text-xs underline"
          >
            Ocultar
          </button>
        </div>
      ) : null}

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-xs font-medium text-danger"
        >
          {errorMessage}
        </div>
      ) : null}

      {/* Net Worth Separation Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
            Liquidez operable
          </p>
          <p className="tabular-nums mt-1.5 text-2xl font-bold text-brand">
            {formatMoney(separation.operableLiquidity)}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            Disponible para gasto mensual
          </p>
        </Card>

        <Card>
          <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
            Ahorro familiar congelado
          </p>
          <p className="tabular-nums mt-1.5 text-2xl font-bold text-vault">
            {formatMoney(separation.frozenSavings)}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            0% interés · Capital no líquido
          </p>
        </Card>

        <Card>
          <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
            Capital invertido activo
          </p>
          <p className="tabular-nums mt-1.5 text-2xl font-bold text-growth">
            {formatMoney(separation.totalInvestedWealth)}
          </p>
          <p className="tabular-nums mt-1 text-xs text-ink-muted">
            Retorno proyectado: +{formatMoney(separation.activePortfolioProjectedReturn)}
          </p>
        </Card>

        <Card>
          <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
            Patrimonio total consolidado
          </p>
          <p className="tabular-nums mt-1.5 text-2xl font-bold text-ink">
            {formatMoney(separation.totalNetWorth)}
          </p>
          <p className="tabular-nums mt-1 text-xs text-ink-muted">
            Meta mensual: {formatMoney(monthlyInvestmentTarget)} inversión
          </p>
        </Card>
      </div>

      {/* Dedicated Frozen Family Savings Section */}
      <FrozenVaultSection
        accounts={accounts}
        frozenBalance={separation.frozenSavings}
        monthlyFrozenTarget={monthlyFrozenTarget}
      />

      {/* Custom Investment Vehicles Portfolio */}
      <Card>
        <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-growth" />
            <div>
              <h2 className="text-base font-bold text-ink">
                Portafolio de inversión ({formatMoney(monthlyInvestmentTarget)}/mes)
              </h2>
              <p className="text-xs text-ink-muted">
                Distribución recomendada: {formatMoney(INVESTMENT_MONTHLY_SPLIT.emergencyLiquidMonthly)} Fondo de Emergencia Líquido + {formatMoney(INVESTMENT_MONTHLY_SPLIT.growthAssetsMonthly)} Activos de Crecimiento.
              </p>
            </div>
          </div>
        </div>

        {loading ? (
          <p className="text-xs text-ink-muted">Cargando instrumentos...</p>
        ) : investments.length === 0 ? (
          <div className="rounded-xl border border-dashed border-surface-border bg-canvas p-6 text-center">
            <p className="text-sm font-semibold text-ink">
              Aún no has registrado instrumentos de inversión
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              Agrega pólizas a plazo fijo, cuentas remuneradas, ETFs o tu fondo de emergencia.
            </p>
            <Button
              size="sm"
              className="mt-3"
              onClick={() => {
                setEditingInvestment(null);
                setModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Agregar primer instrumento
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {investments.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-surface-border bg-canvas p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-ink">{item.name}</h3>
                    <p className="text-xs text-ink-muted">
                      {INSTRUMENT_TYPE_LABELS[item.instrumentType]}
                    </p>
                  </div>
                  <span className="rounded-md bg-growth/15 px-2 py-0.5 text-[11px] font-semibold text-growth">
                    {INVESTMENT_STATUS_LABELS[item.status]}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-xl border border-surface-border bg-surface p-3 text-xs">
                  <div>
                    <p className="text-[11px] text-ink-muted">Capital</p>
                    <p className="tabular-nums font-bold text-ink">
                      {formatMoney(item.principalInvested)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-ink-muted">Tasa anual</p>
                    <p className="tabular-nums font-bold text-brand">
                      {item.annualYieldRate.toFixed(2)}%
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-ink-muted">Proyectado</p>
                    <p className="tabular-nums font-bold text-growth">
                      +{formatMoney(item.projectedReturn)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 text-[11px] text-ink-muted">
                  <span>
                    Inicio: {item.startDate}
                    {item.maturityDate ? ` · Vence: ${item.maturityDate}` : " · Sin vencimiento"}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingInvestment(item);
                        setModalOpen(true);
                      }}
                      aria-label={`Editar ${item.name}`}
                      className="rounded-lg border border-surface-border bg-surface p-1.5 text-ink-muted hover:text-ink"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(item)}
                      aria-label={`Eliminar ${item.name}`}
                      className="rounded-lg border border-surface-border bg-surface p-1.5 text-danger/80 hover:bg-danger/10 hover:text-danger"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Interactive Compound Interest Simulator */}
      <CompoundSimulatorCard
        defaultInitialPrincipal={separation.totalInvestedWealth}
        defaultMonthlyContribution={monthlyInvestmentTarget}
      />

      {modalOpen ? (
        <InvestmentFormModal
          initialInvestment={editingInvestment}
          accounts={accounts}
          onClose={() => {
            setModalOpen(false);
            setEditingInvestment(null);
          }}
          onSave={handleSaveInvestment}
        />
      ) : null}
    </div>
  );
}
