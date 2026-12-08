"use client";

import { buildExcelSheetsData } from "@backend/domain/report.engine";
import type { MonthlyReportDataset } from "@shared/types";

export async function exportMonthlyExcel(
  dataset: MonthlyReportDataset
): Promise<string> {
  const XLSX = await import("xlsx");
  const sheets = buildExcelSheetsData(dataset);
  const workbook = XLSX.utils.book_new();

  const movementsSheet = XLSX.utils.json_to_sheet(
    sheets.Movimientos.length > 0
      ? sheets.Movimientos
      : [
          {
            Fecha: "",
            Tipo: "",
            Descripción: "Sin movimientos registrados en este mes",
            Categoría: "",
            Cuenta: "",
            "Monto (USD)": 0,
            "Comisión (USD)": 0,
            Notas: "",
          },
        ]
  );

  const accountsSheet = XLSX.utils.json_to_sheet(sheets.Cuentas);
  const investmentsSheet = XLSX.utils.json_to_sheet(
    sheets.Inversiones.length > 0
      ? sheets.Inversiones
      : [
          {
            Instrumento: "Sin instrumentos registrados",
            Tipo: "",
            "Capital Invertido (USD)": 0,
            "Tasa Anual (%)": 0,
            "Retorno Proyectado (USD)": 0,
            Estado: "",
            Inicio: "",
            Vencimiento: "",
          },
        ]
  );
  const loansSheet = XLSX.utils.json_to_sheet(
    sheets.Préstamos.length > 0
      ? sheets.Préstamos
      : [
          {
            Persona: "Sin préstamos registrados",
            Estado: "",
            "Monto Prestado (USD)": 0,
            "Saldo por Cobrar (USD)": 0,
            "Fecha Préstamo": "",
            "Fecha Límite": "",
            Notas: "",
          },
        ]
  );

  XLSX.utils.book_append_sheet(workbook, movementsSheet, "Movimientos");
  XLSX.utils.book_append_sheet(workbook, accountsSheet, "Cuentas");
  XLSX.utils.book_append_sheet(workbook, investmentsSheet, "Inversiones");
  XLSX.utils.book_append_sheet(workbook, loansSheet, "Préstamos");

  const filename = `FinancialApp_${dataset.monthKey}.xlsx`;
  XLSX.writeFile(workbook, filename);
  return filename;
}
