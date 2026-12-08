import Link from "next/link";
import { ArrowRight, Lock, ShieldCheck, TrendingUp, Wallet } from "lucide-react";
import { AuthGuard } from "@/features/auth/components/AuthGuard";
import type { AuthUserSummary } from "@/features/auth/types";
import { Card } from "@/shared/components/ui/Card";
import { getSupabaseEnv } from "@/shared/lib/env";
import { createSupabaseServerClient } from "@/shared/lib/supabase/server";
import { formatCurrency } from "@/shared/utils/currency";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { isConfigured } = getSupabaseEnv();
  let initialUser: AuthUserSummary | null = null;

  if (isConfigured) {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const metaName = user.user_metadata?.full_name;
      initialUser = {
        id: user.id,
        email: user.email ?? null,
        fullName: typeof metaName === "string" ? metaName : null,
      };
    }
  }

  return (
    <AuthGuard initialUser={initialUser} supabaseConfigured={isConfigured}>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold tracking-tight text-ink md:text-2xl">
            Resumen financiero base
          </h1>
          <p className="text-sm text-ink-muted">
            Estructura inicial de presupuesto base cero, bóvedas y acceso rápido con PIN.
          </p>
        </div>

        {!isConfigured ? (
          <Card className="border-vault/40 bg-vault/10">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-vault" />
              <div className="text-xs text-ink">
                <p className="font-semibold">
                  Modo vista previa local (Supabase pendiente)
                </p>
                <p className="mt-1 text-ink-muted">
                  Agrega tus variables en{" "}
                  <code className="font-mono font-semibold">.env.local</code>{" "}
                  para activar el inicio de sesión único y la sincronización en PostgreSQL.
                </p>
              </div>
            </div>
          </Card>
        ) : null}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                Ingreso mensual
              </span>
              <Wallet className="h-4 w-4 text-brand" />
            </div>
            <p className="tabular-nums mt-2 text-2xl font-bold text-ink">
              {formatCurrency(675)}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              Acreditación día 1 de cada mes
            </p>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                Liquidez operable
              </span>
              <ShieldCheck className="h-4 w-4 text-brand" />
            </div>
            <p className="tabular-nums mt-2 text-2xl font-bold text-brand">
              {formatCurrency(390)}
            </p>
            <p className="tabular-nums mt-1 text-xs text-ink-muted">
              Límite diario base: {formatCurrency(13)}/día
            </p>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                Bóveda inversión
              </span>
              <TrendingUp className="h-4 w-4 text-growth" />
            </div>
            <p className="tabular-nums mt-2 text-2xl font-bold text-growth">
              {formatCurrency(200)}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              $80 emergencia + $120 crecimiento
            </p>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                Compromisos + congelado
              </span>
              <Lock className="h-4 w-4 text-vault" />
            </div>
            <p className="tabular-nums mt-2 text-2xl font-bold text-vault">
              {formatCurrency(85)}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              $60 servicios + $15 suscripciones + $10 familiar
            </p>
          </Card>
        </div>

        <Card className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-sm font-bold text-ink">
              Mapeo multi-cuenta y conciliación real
            </h2>
            <p className="mt-1 text-xs text-ink-muted">
              Administra tus cuentas bancarias, Deuna! y efectivo, ejecuta transferencias con control de comisión ($0.41) y cuadra saldos reales.
            </p>
          </div>
          <Link
            href="/accounts"
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90 dark:text-slate-950"
          >
            <span>Gestionar cuentas</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Card>
      </div>
    </AuthGuard>
  );
}
