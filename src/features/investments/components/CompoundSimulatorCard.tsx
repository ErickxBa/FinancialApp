"use client";

import { useMemo, useState } from "react";
import { Calculator } from "lucide-react";
import { Card } from "@/shared/components/ui/Card";
import { Input } from "@/shared/components/ui/Input";
import { usePrivacyMode } from "@/shared/hooks/usePrivacyMode";
import { computeStandardHorizonProjections } from "@/features/investments/utils/investmentMath";
import { INVESTMENT_MONTHLY_SPLIT } from "@/features/investments/types";

interface CompoundSimulatorCardProps {
  defaultInitialPrincipal: number;
  defaultMonthlyContribution?: number;
}

export function CompoundSimulatorCard({
  defaultInitialPrincipal,
  defaultMonthlyContribution = INVESTMENT_MONTHLY_SPLIT.totalMonthlyTarget,
}: CompoundSimulatorCardProps) {
  const { formatMoney } = usePrivacyMode();
  const [initialPrincipalRaw, setInitialPrincipalRaw] = useState(
    defaultInitialPrincipal.toFixed(2)
  );
  const [monthlyContributionRaw, setMonthlyContributionRaw] = useState(
    defaultMonthlyContribution.toFixed(2)
  );
  const [annualRate, setAnnualRate] = useState(8);

  const projections = useMemo(() => {
    const initialPrincipal = Math.max(0, Number(initialPrincipalRaw) || 0);
    const monthlyContribution = Math.max(
      0,
      Number(monthlyContributionRaw) || 0
    );
    return computeStandardHorizonProjections({
      initialPrincipal,
      monthlyContribution,
      annualRatePercent: annualRate,
    });
  }, [annualRate, initialPrincipalRaw, monthlyContributionRaw]);

  const cards = [
    { label: "A 1 año", data: projections.oneYear },
    { label: "A 3 años", data: projections.threeYears },
    { label: "A 5 años", data: projections.fiveYears },
  ];

  return (
    <Card>
      <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-growth/15 text-growth">
            <Calculator className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-ink">
              Simulador de interés compuesto
            </h2>
            <p className="text-xs text-ink-muted">
              Proyección de crecimiento patrimonial con capitalización mensual a 1, 3 y 5 años.
            </p>
          </div>
        </div>

        <span className="tabular-nums rounded-lg bg-growth/15 px-3 py-1 text-xs font-bold text-growth">
          Tasa anual: {annualRate.toFixed(1)}%
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Input
          id="sim-initial"
          label="Capital inicial ($)"
          type="number"
          step="10"
          min="0"
          value={initialPrincipalRaw}
          onChange={(e) => setInitialPrincipalRaw(e.target.value)}
          className="tabular-nums"
        />

        <Input
          id="sim-monthly"
          label="Aporte mensual ($)"
          type="number"
          step="10"
          min="0"
          value={monthlyContributionRaw}
          onChange={(e) => setMonthlyContributionRaw(e.target.value)}
          className="tabular-nums"
        />

        <div className="flex flex-col justify-between gap-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="sim-rate"
              className="text-xs font-medium uppercase tracking-wide text-ink-muted"
            >
              Rendimiento anual estimado
            </label>
            <span className="tabular-nums text-xs font-bold text-growth">
              {annualRate.toFixed(1)}%
            </span>
          </div>
          <input
            id="sim-rate"
            type="range"
            min="4"
            max="12"
            step="0.5"
            value={annualRate}
            onChange={(e) => setAnnualRate(Number(e.target.value))}
            className="h-11 w-full cursor-pointer accent-emerald-600 dark:accent-emerald-400"
          />
          <div className="flex justify-between text-[10px] text-ink-muted">
            <span>4% conservador</span>
            <span>8% moderado</span>
            <span>12% dinámico</span>
          </div>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        {cards.map(({ label, data }) => {
          const contributedPct =
            data.finalBalance > 0
              ? (data.totalContributed / data.finalBalance) * 100
              : 100;
          const interestPct = Math.max(0, 100 - contributedPct);

          return (
            <div
              key={label}
              className="rounded-2xl border border-surface-border bg-canvas p-4"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                {label}
              </p>
              <p className="tabular-nums mt-1 text-2xl font-extrabold text-ink">
                {formatMoney(data.finalBalance)}
              </p>

              <div className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-surface-border/40">
                <div
                  className="h-full bg-brand"
                  style={{ width: `${contributedPct}%` }}
                  title="Capital aportado"
                />
                <div
                  className="h-full bg-growth"
                  style={{ width: `${interestPct}%` }}
                  title="Interés compuesto ganado"
                />
              </div>

              <div className="mt-3 flex flex-col gap-1 text-xs">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-ink-muted">
                    <span className="h-2 w-2 rounded-full bg-brand" />
                    Aportado
                  </span>
                  <span className="tabular-nums font-semibold text-ink">
                    {formatMoney(data.totalContributed)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-ink-muted">
                    <span className="h-2 w-2 rounded-full bg-growth" />
                    Interés ganado
                  </span>
                  <span className="tabular-nums font-bold text-growth">
                    +{formatMoney(data.totalInterestEarned)}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
