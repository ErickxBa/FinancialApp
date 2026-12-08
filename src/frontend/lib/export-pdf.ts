"use client";

import {
  aggregateMonthlyReport,
  translateTransactionType,
} from "@backend/domain/report.engine";
import { ACCOUNT_TYPE_LABELS, type MonthlyReportDataset } from "@shared/types";
import { formatCurrency } from "@shared/utils/currency";

interface JsPdfWithAutoTable {
  lastAutoTable?: { finalY?: number };
}

export async function exportMonthlyPdf(
  dataset: MonthlyReportDataset
): Promise<string> {
  const { jsPDF } = await import("jspdf");
  const autoTableModule = await import("jspdf-autotable");
  const autoTable = autoTableModule.default;

  const stats = aggregateMonthlyReport(dataset);
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  doc.setFontSize(16);
  doc.setTextColor(15, 118, 110);
  doc.text("FinancialApp - Estado Financiero Mensual", 14, 18);

  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Período: ${dataset.monthLabel}   |   Generado: ${new Date().toISOString().slice(0, 10)}`,
    14,
    25
  );

  autoTable(doc, {
    startY: 31,
    head: [["Indicador financiero", "Valor"]],
    body: [
      ["Ingreso mensual configurado", formatCurrency(dataset.summary.monthlyIncome)],
      [
        "Compromisos fijos y ahorro congelado",
        formatCurrency(dataset.summary.committedOutflows),
      ],
      [
        "Asignación mensual a inversión",
        formatCurrency(dataset.summary.investmentAllocation),
      ],
      [
        "Presupuesto operable base",
        formatCurrency(dataset.summary.operableBudgetBase),
      ],
      ["Gasto operable del mes", formatCurrency(dataset.summary.operableSpent)],
      [
        "Liquidez operable restante",
        formatCurrency(dataset.summary.remainingOperableBalance),
      ],
      [
        "Límite diario seguro (Burn Rate)",
        `${formatCurrency(dataset.burnRate.dailySafeLimit)}/día (${dataset.burnRate.healthLabel})`,
      ],
      [
        "Comisiones interbancarias pagadas",
        formatCurrency(stats.totalTransferFees),
      ],
      ["Dinero prestado por cobrar", formatCurrency(stats.receivableLoans)],
    ],
    theme: "grid",
    headStyles: { fillColor: [15, 118, 110] },
    styles: { fontSize: 9 },
  });

  const afterSummaryY =
    ((doc as unknown as JsPdfWithAutoTable).lastAutoTable?.finalY ?? 100) + 8;

  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text("Saldos por cuenta", 14, afterSummaryY);

  autoTable(doc, {
    startY: afterSummaryY + 3,
    head: [["Cuenta", "Tipo", "Institución", "Saldo (USD)"]],
    body: dataset.accounts.map((acc) => [
      acc.name,
      ACCOUNT_TYPE_LABELS[acc.accountType],
      acc.institution,
      formatCurrency(acc.balance),
    ]),
    theme: "striped",
    headStyles: { fillColor: [17, 24, 39] },
    styles: { fontSize: 8.5 },
  });

  const afterAccountsY =
    ((doc as unknown as JsPdfWithAutoTable).lastAutoTable?.finalY ?? 150) + 8;

  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(`Movimientos de ${dataset.monthLabel}`, 14, afterAccountsY);

  const categoryMap = new Map(dataset.categories.map((c) => [c.id, c.name]));
  const txRows =
    dataset.transactions.length > 0
      ? dataset.transactions.map((tx) => [
          tx.occurredAt.slice(0, 10),
          translateTransactionType(tx.transactionType),
          tx.description,
          tx.categoryId ? categoryMap.get(tx.categoryId) ?? "General" : "General",
          formatCurrency(tx.amount),
          formatCurrency(tx.feeAmount),
        ])
      : [["-", "-", "Sin movimientos en este período", "-", "$0.00", "$0.00"]];

  autoTable(doc, {
    startY: afterAccountsY + 3,
    head: [["Fecha", "Tipo", "Descripción", "Categoría", "Monto", "Comisión"]],
    body: txRows,
    theme: "striped",
    headStyles: { fillColor: [15, 118, 110] },
    styles: { fontSize: 8 },
  });

  const filename = `FinancialApp_Estado_${dataset.monthKey}.pdf`;
  doc.save(filename);
  return filename;
}
