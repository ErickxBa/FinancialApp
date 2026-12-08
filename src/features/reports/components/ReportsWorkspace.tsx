"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  FileBarChart2,
  FileSpreadsheet,
  FileText,
  ShieldAlert,
} from "lucide-react";
import { Button } from "@/shared/components/ui/Button";
import { Card } from "@/shared/components/ui/Card";
import { usePrivacyMode } from "@/shared/hooks/usePrivacyMode";
import { useReports } from "@/features/reports/hooks/useReports";
import {
  aggregateMonthlyReport,
  translateTransactionType,
} from "@/features/reports/utils/reportAggregator";
import {
  exportMonthlyExcel,
  exportMonthlyPdf,
} from "@/features/reports/services/reportExportService";

interface ReportsWorkspaceProps {
  userId: string;
  supabaseConfigured: boolean;
}

export function ReportsWorkspace({
  userId,
  supabaseConfigured,
}: ReportsWorkspaceProps) {
  const { formatMoney } = usePrivacyMode();
  const { monthKey, setMonthKey, dataset, loading, errorMessage } = useReports(
    userId,
    supabaseConfigured
  );
  const [exportingType, setExportingType] = useState<"excel" | "pdf" | null>(
    null
  );
  const [exportMessage, setExportMessage] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const stats = useMemo(
    () => (dataset ? aggregateMonthlyReport(dataset) : null),
    [dataset]
  );

  const categoryNames = useMemo(
    () => new Map((dataset?.categories ?? []).map((c) => [c.id, c.name])),
    [dataset]
  );
  const accountNames = useMemo(
    () => new Map((dataset?.accounts ?? []).map((a) => [a.id, a.name])),
    [dataset]
  );

  async function handleExportExcel() {
    if (!dataset) {
      return;
    }
    setExportError(null);
    setExportMessage(null);
    setExportingType("excel");
    try {
      const filename = await exportMonthlyExcel(dataset);
      setExportMessage(`Libro Excel generado: ${filename}`);
    } catch {
      setExportError("No se pudo generar el archivo Excel.");
    } finally {
      setExportingType(null);
    }
  }

  async function handleExportPdf() {
    if (!dataset) {
      return;
    }
    setExportError(null);
    setExportMessage(null);
    setExportingType("pdf");
    try {
      const filename = await exportMonthlyPdf(dataset);
      setExportMessage(`Estado de cuenta PDF generado: ${filename}`);
    } catch {
      setExportError("No se pudo generar el reporte PDF.");
    } finally {
      setExportingType(null);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-ink md:text-2xl">
            Reportes contables (Excel y PDF)
          </h1>
          <p className="text-sm text-ink-muted">
            Exporta tus estados financieros mensuales con detalle de movimientos, cuentas, inversiones y préstamos.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="report-month" className="text-xs font-semibold text-ink-muted">
            Período:
          </label>
          <input
            id="report-month"
            type="month"
            value={monthKey}
            onChange={(e) => setMonthKey(e.target.value)}
            className="h-10 rounded-xl border border-surface-border bg-surface px-3 text-sm font-semibold text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
          />
        </div>
      </div>

      {!supabaseConfigured ? (
        <Card className="border-vault/40 bg-vault/10">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-vault" />
            <p className="text-xs text-ink">
              <span className="font-semibold">Modo vista previa local:</span>{" "}
              los reportes incluyen los datos guardados en este navegador.
            </p>
          </div>
        </Card>
      ) : null}

      {exportMessage ? (
        <div className="flex items-center justify-between rounded-xl border border-growth/40 bg-growth/10 px-4 py-3 text-xs font-medium text-growth">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {exportMessage}
          </span>
          <button
            type="button"
            onClick={() => setExportMessage(null)}
            className="underline"
          >
            Ocultar
          </button>
        </div>
      ) : null}

      {errorMessage || exportError ? (
        <div
          role="alert"
          className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-xs font-medium text-danger"
        >
          {errorMessage ?? exportError}
        </div>
      ) : null}

      <Card>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand/15 text-brand">
              <FileBarChart2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-ink">
                Exportación de {dataset?.monthLabel ?? monthKey}
              </h2>
              <p className="text-xs text-ink-muted">
                Generación 100% en tu navegador sin enviar datos a terceros.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="secondary"
              disabled={!dataset || loading || exportingType !== null}
              onClick={() => void handleExportExcel()}
            >
              <FileSpreadsheet className="h-4 w-4 text-growth" />
              {exportingType === "excel"
                ? "Generando..."
                : "Descargar Excel (.xlsx)"}
            </Button>

            <Button
              disabled={!dataset || loading || exportingType !== null}
              onClick={() => void handleExportPdf()}
            >
              <FileText className="h-4 w-4" />
              {exportingType === "pdf"
                ? "Generando..."
                : "Descargar PDF (.pdf)"}
            </Button>
          </div>
        </div>
      </Card>

      {loading || !dataset || !stats ? (
        <Card>
          <p className="text-sm text-ink-muted">Preparando resumen mensual...</p>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                Gasto total del período
              </p>
              <p className="tabular-nums mt-1.5 text-2xl font-bold text-danger">
                {formatMoney(stats.totalExpenses)}
              </p>
              <p className="tabular-nums mt-1 text-xs text-ink-muted">
                {stats.transactionCount} movimientos registrados
              </p>
            </Card>

            <Card>
              <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                Liquidez operable
              </p>
              <p className="tabular-nums mt-1.5 text-2xl font-bold text-brand">
                {formatMoney(stats.operableLiquidity)}
              </p>
              <p className="tabular-nums mt-1 text-xs text-ink-muted">
                Ritmo seguro: {formatMoney(dataset.burnRate.dailySafeLimit)}/día
              </p>
            </Card>

            <Card>
              <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                Inversión y congelado
              </p>
              <p className="tabular-nums mt-1.5 text-2xl font-bold text-growth">
                {formatMoney(stats.investedWealth)}
              </p>
              <p className="tabular-nums mt-1 text-xs text-ink-muted">
                Ahorro congelado: {formatMoney(stats.frozenSavings)}
              </p>
            </Card>

            <Card>
              <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                Por cobrar y comisiones
              </p>
              <p className="tabular-nums mt-1.5 text-2xl font-bold text-vault">
                {formatMoney(stats.receivableLoans)}
              </p>
              <p className="tabular-nums mt-1 text-xs text-ink-muted">
                Comisiones bancarias: {formatMoney(stats.totalTransferFees)}
              </p>
            </Card>
          </div>

          <Card>
            <h2 className="mb-3 text-sm font-bold text-ink">
              Detalle de movimientos — {dataset.monthLabel}
            </h2>

            {dataset.transactions.length === 0 ? (
              <p className="rounded-xl border border-dashed border-surface-border bg-canvas p-4 text-center text-xs text-ink-muted">
                No existen movimientos registrados para este mes.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-surface-border text-[11px] uppercase tracking-wide text-ink-muted">
                    <tr>
                      <th className="py-2 pr-3">Fecha</th>
                      <th className="py-2 pr-3">Tipo</th>
                      <th className="py-2 pr-3">Descripción</th>
                      <th className="py-2 pr-3">Categoría</th>
                      <th className="py-2 pr-3">Cuenta</th>
                      <th className="py-2 pr-3 text-right">Monto</th>
                      <th className="py-2 text-right">Comisión</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-border">
                    {dataset.transactions.map((tx) => (
                      <tr key={tx.id}>
                        <td className="tabular-nums py-2.5 pr-3 text-ink-muted">
                          {tx.occurredAt.slice(0, 10)}
                        </td>
                        <td className="py-2.5 pr-3 font-medium text-ink">
                          {translateTransactionType(tx.transactionType)}
                        </td>
                        <td className="py-2.5 pr-3 font-semibold text-ink">
                          {tx.description}
                        </td>
                        <td className="py-2.5 pr-3 text-ink-muted">
                          {tx.categoryId
                            ? categoryNames.get(tx.categoryId) ?? "General"
                            : "General"}
                        </td>
                        <td className="py-2.5 pr-3 text-ink-muted">
                          {accountNames.get(tx.accountId) ?? "Cuenta"}
                        </td>
                        <td className="tabular-nums py-2.5 pr-3 text-right font-bold text-ink">
                          {formatMoney(tx.amount)}
                        </td>
                        <td className="tabular-nums py-2.5 text-right text-danger">
                          {formatMoney(tx.feeAmount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
