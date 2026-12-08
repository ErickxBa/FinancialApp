import { ACCOUNT_TYPE_LABELS } from "@/features/accounts/types";
import { separateNetWorthBuckets } from "@/features/investments/utils/investmentMath";
import {
  INSTRUMENT_TYPE_LABELS,
  INVESTMENT_STATUS_LABELS,
} from "@/features/investments/types";
import { LOAN_STATUS_LABELS } from "@/features/loans/types";
import { summarizeLoans } from "@/features/loans/utils/loanMath";
import type { ExpenseTransaction } from "@/features/transactions/types";
import { addCurrency, roundCurrency, sumCurrency } from "@/shared/utils/math";
import type {
  ExcelWorkbookSheetsData,
  MonthlyReportDataset,
  ReportAggregationStats,
} from "@/features/reports/types";

const SPANISH_MONTHS = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
] as const;

const TRANSACTION_TYPE_LABELS: Record<string, string> = {
  EXPENSE: "Gasto",
  INCOME: "Ingreso",
  TRANSFER: "Transferencia",
  ADJUSTMENT: "Ajuste de conciliación",
  INVESTMENT: "Inversión",
  LOAN_DISBURSEMENT: "Préstamo otorgado",
  LOAN_REPAYMENT: "Abono de préstamo",
};

export function getCurrentMonthKey(referenceDate: Date = new Date()): string {
  const year = referenceDate.getFullYear();
  const month = String(referenceDate.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export function formatMonthLabel(monthKey: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey.trim());
  if (!match) {
    return monthKey;
  }
  const year = match[1];
  const monthIdx = Number(match[2]) - 1;
  const monthName = SPANISH_MONTHS[monthIdx] ?? match[2];
  return `${monthName} ${year}`;
}

export function getMonthReferenceDate(
  monthKey: string,
  now: Date = new Date()
): Date {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey.trim());
  if (!match) {
    return now;
  }
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  if (year === now.getFullYear() && monthIndex === now.getMonth()) {
    return now;
  }
  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
  return new Date(year, monthIndex, lastDay);
}

export function filterTransactionsByMonth(
  transactions: readonly ExpenseTransaction[],
  monthKey: string
): ExpenseTransaction[] {
  return transactions.filter((tx) => tx.occurredAt.slice(0, 7) === monthKey);
}

export function translateTransactionType(transactionType: string): string {
  return TRANSACTION_TYPE_LABELS[transactionType] ?? transactionType;
}

export function aggregateMonthlyReport(
  dataset: MonthlyReportDataset
): ReportAggregationStats {
  const totalExpenses = sumCurrency(
    dataset.transactions
      .filter((tx) => tx.transactionType === "EXPENSE")
      .map((tx) => tx.amount)
  );

  const transfers = dataset.transactions.filter(
    (tx) => tx.transactionType === "TRANSFER"
  );
  const totalTransfers = sumCurrency(transfers.map((tx) => tx.amount));
  const totalTransferFees = sumCurrency(transfers.map((tx) => tx.feeAmount));

  const totalAdjustmentsNet = sumCurrency(
    dataset.transactions
      .filter((tx) => tx.transactionType === "ADJUSTMENT")
      .map((tx) => tx.amount)
  );

  const buckets = separateNetWorthBuckets(
    dataset.accounts,
    dataset.investments
  );
  const loanSummary = summarizeLoans(dataset.loans);

  return {
    totalExpenses,
    totalTransfers,
    totalTransferFees: addCurrency(0, totalTransferFees),
    totalAdjustmentsNet,
    operableLiquidity: buckets.operableLiquidity,
    frozenSavings: buckets.frozenSavings,
    investedWealth: buckets.totalInvestedWealth,
    receivableLoans: loanSummary.totalReceivableBalance,
    transactionCount: dataset.transactions.length,
  };
}

export function buildExcelSheetsData(
  dataset: MonthlyReportDataset
): ExcelWorkbookSheetsData {
  const categoryNames = new Map(
    dataset.categories.map((cat) => [cat.id, cat.name])
  );
  const accountNames = new Map(
    dataset.accounts.map((acc) => [acc.id, acc.name])
  );

  const movementsRows = dataset.transactions.map((tx) => ({
    Fecha: tx.occurredAt.slice(0, 10),
    Tipo: translateTransactionType(tx.transactionType),
    Descripción: tx.description,
    Categoría: tx.categoryId
      ? categoryNames.get(tx.categoryId) ?? "General"
      : "General",
    Cuenta: accountNames.get(tx.accountId) ?? "Cuenta",
    "Monto (USD)": roundCurrency(tx.amount),
    "Comisión (USD)": roundCurrency(tx.feeAmount),
    Notas: tx.notes ?? "",
  }));

  const accountRows = dataset.accounts.map((acc) => ({
    Nombre: acc.name,
    Tipo: ACCOUNT_TYPE_LABELS[acc.accountType],
    Institución: acc.institution,
    "Saldo (USD)": roundCurrency(acc.balance),
    "Comisión Interbancaria (USD)": roundCurrency(acc.interbankFee),
  }));

  const investmentRows = dataset.investments.map((inv) => ({
    Instrumento: inv.name,
    Tipo: INSTRUMENT_TYPE_LABELS[inv.instrumentType],
    "Capital Invertido (USD)": roundCurrency(inv.principalInvested),
    "Tasa Anual (%)": Number(inv.annualYieldRate.toFixed(2)),
    "Retorno Proyectado (USD)": roundCurrency(inv.projectedReturn),
    Estado: INVESTMENT_STATUS_LABELS[inv.status],
    Inicio: inv.startDate,
    Vencimiento: inv.maturityDate ?? "Sin vencimiento",
  }));

  const loanRows = dataset.loans.map((loan) => ({
    Persona: loan.borrowerName,
    Estado: LOAN_STATUS_LABELS[loan.status],
    "Monto Prestado (USD)": roundCurrency(loan.principalAmount),
    "Saldo por Cobrar (USD)": roundCurrency(loan.remainingBalance),
    "Fecha Préstamo": loan.loanDate,
    "Fecha Límite": loan.dueDate ?? "Sin fecha límite",
    Notas: loan.notes ?? "",
  }));

  return {
    Movimientos: movementsRows,
    Cuentas: accountRows,
    Inversiones: investmentRows,
    Préstamos: loanRows,
  };
}
