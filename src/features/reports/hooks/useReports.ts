"use client";

import { useCallback, useEffect, useState } from "react";
import { loadMonthlyReportDataset } from "@/features/reports/services/reportDataService";
import { getCurrentMonthKey } from "@/features/reports/utils/reportAggregator";
import type { MonthlyReportDataset } from "@/features/reports/types";

export function useReports(userId: string, supabaseConfigured: boolean) {
  const [monthKey, setMonthKey] = useState<string>(() => getCurrentMonthKey());
  const [dataset, setDataset] = useState<MonthlyReportDataset | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const refreshReport = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const data = await loadMonthlyReportDataset({
        userId,
        monthKey,
        supabaseConfigured,
      });
      setDataset(data);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "No se pudieron cargar los datos del reporte."
      );
    } finally {
      setLoading(false);
    }
  }, [monthKey, supabaseConfigured, userId]);

  useEffect(() => {
    void refreshReport();
  }, [refreshReport]);

  return {
    monthKey,
    setMonthKey,
    dataset,
    loading,
    errorMessage,
    refreshReport,
  };
}
