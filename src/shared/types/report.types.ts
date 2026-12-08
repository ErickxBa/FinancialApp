import type { Account } from "@shared/types/account.types";
import type {
  BudgetCategory,
  BurnRateMetrics,
  ZeroBasedSummary,
} from "@shared/types/budget.types";
import type { InvestmentInstrument } from "@shared/types/investment.types";
import type { PersonalLoan } from "@shared/types/loan.types";
import type { ExpenseTransaction } from "@shared/types/transaction.types";

export interface MonthlyReportDataset {
  monthKey: string;
  monthLabel: string;
  summary: ZeroBasedSummary;
  burnRate: BurnRateMetrics;
  accounts: Account[];
  categories: BudgetCategory[];
  transactions: ExpenseTransaction[];
  investments: InvestmentInstrument[];
  loans: PersonalLoan[];
}

export interface ReportAggregationStats {
  totalExpenses: number;
  totalTransfers: number;
  totalTransferFees: number;
  totalAdjustmentsNet: number;
  operableLiquidity: number;
  frozenSavings: number;
  investedWealth: number;
  receivableLoans: number;
  transactionCount: number;
}

export interface ExcelMovementRow {
  Fecha: string;
  Tipo: string;
  Descripción: string;
  Categoría: string;
  Cuenta: string;
  "Monto (USD)": number;
  "Comisión (USD)": number;
  Notas: string;
}

export interface ExcelAccountRow {
  Nombre: string;
  Tipo: string;
  Institución: string;
  "Saldo (USD)": number;
  "Comisión Interbancaria (USD)": number;
}

export interface ExcelInvestmentRow {
  Instrumento: string;
  Tipo: string;
  "Capital Invertido (USD)": number;
  "Tasa Anual (%)": number;
  "Retorno Proyectado (USD)": number;
  Estado: string;
  Inicio: string;
  Vencimiento: string;
}

export interface ExcelLoanRow {
  Persona: string;
  Estado: string;
  "Monto Prestado (USD)": number;
  "Saldo por Cobrar (USD)": number;
  "Fecha Préstamo": string;
  "Fecha Límite": string;
  Notas: string;
}

export interface ExcelWorkbookSheetsData {
  Movimientos: ExcelMovementRow[];
  Cuentas: ExcelAccountRow[];
  Inversiones: ExcelInvestmentRow[];
  Préstamos: ExcelLoanRow[];
}
