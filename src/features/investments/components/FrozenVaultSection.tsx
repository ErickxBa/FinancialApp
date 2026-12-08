"use client";

import Link from "next/link";
import { ArrowRight, Lock } from "lucide-react";
import { Card } from "@/shared/components/ui/Card";
import { usePrivacyMode } from "@/shared/hooks/usePrivacyMode";
import type { Account } from "@/features/accounts/types";
import { roundCurrency } from "@/shared/utils/math";

interface FrozenVaultSectionProps {
  accounts: readonly Account[];
  frozenBalance: number;
  monthlyFrozenTarget: number;
}

export function FrozenVaultSection({
  accounts,
  frozenBalance,
  monthlyFrozenTarget,
}: FrozenVaultSectionProps) {
  const { formatMoney } = usePrivacyMode();
  const frozenAccounts = accounts.filter(
    (acc) => !acc.isArchived && acc.accountType === "FROZEN_SAVINGS"
  );
  const annualLinearProjection = roundCurrency(monthlyFrozenTarget * 12);

  return (
    <Card className="border-vault/40 bg-vault/5">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-vault/15 text-vault">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-ink">
                Bóveda Familiar Congelada
              </h2>
              <span className="rounded-md bg-vault/15 px-2 py-0.5 text-[11px] font-semibold text-vault">
                0.00% rendimiento · No operable
              </span>
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              Ahorro familiar aislado de tu liquidez operable ({formatMoney(monthlyFrozenTarget)}/mes). No se mezcla con tu límite diario de gasto ni con tu portafolio activo.
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-start md:items-end">
          <span className="text-[11px] font-medium uppercase tracking-wide text-ink-muted">
            Saldo congelado acumulado
          </span>
          <span className="tabular-nums text-2xl font-bold text-vault">
            {formatMoney(frozenBalance)}
          </span>
          <span className="tabular-nums text-[11px] text-ink-muted">
            Acumulación anual proyectada: {formatMoney(annualLinearProjection)}
          </span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-vault/20 pt-3">
        {frozenAccounts.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {frozenAccounts.map((acc) => (
              <span
                key={acc.id}
                className="tabular-nums rounded-lg border border-vault/30 bg-surface px-2.5 py-1 text-xs font-medium text-ink"
              >
                {acc.name} ({acc.institution}): {formatMoney(acc.balance)}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-xs text-ink-muted">
            Aún no tienes una cuenta de tipo Ahorro congelado vinculada.
          </p>
        )}

        <Link
          href="/accounts"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-vault hover:underline"
        >
          <span>Transferir aporte mensual en Cuentas</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </Card>
  );
}
