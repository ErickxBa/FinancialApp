"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchAccounts } from "@/features/accounts/services/accountService";
import type { Account } from "@/features/accounts/types";
import { fetchProfileTargets } from "@/features/budget/services/budgetService";
import { DEFAULT_BUDGET_NUMBERS } from "@/features/budget/types";
import {
  createInvestment,
  deleteInvestment,
  fetchInvestments,
  updateInvestment,
} from "@/features/investments/services/investmentService";
import { calculateProjectedReturn } from "@/features/investments/utils/investmentMath";
import {
  INVESTMENT_MONTHLY_SPLIT,
  type InvestmentFormInput,
  type InvestmentInstrument,
} from "@/features/investments/types";
import { PREVIEW_ACCOUNTS_KEY } from "@/features/transactions/hooks/useQuickExpenseContext";
import { roundCurrency } from "@/shared/utils/math";

const PREVIEW_INVESTMENTS_KEY = "financialapp_preview_investments_v1";

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function getOneYearLaterIso(): string {
  const date = new Date();
  date.setFullYear(date.getFullYear() + 1);
  return date.toISOString().slice(0, 10);
}

function buildDefaultPreviewInvestments(userId: string): InvestmentInstrument[] {
  const now = new Date().toISOString();
  const startDate = getTodayIso();
  const maturityDate = getOneYearLaterIso();

  return [
    {
      id: "preview-inv-emergency",
      userId,
      accountId: "preview-investment",
      name: "Fondo de Emergencia Líquido",
      instrumentType: "EMERGENCY_LIQUID",
      principalInvested: 80,
      annualYieldRate: 4.5,
      startDate,
      maturityDate: null,
      projectedReturn: calculateProjectedReturn(80, 4.5, startDate, null),
      status: "ACTIVE",
      notes: "Aporte mensual sugerido: $80.00",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "preview-inv-growth",
      userId,
      accountId: "preview-investment",
      name: "Póliza de Crecimiento",
      instrumentType: "FIXED_TERM",
      principalInvested: 120,
      annualYieldRate: 8.2,
      startDate,
      maturityDate,
      projectedReturn: calculateProjectedReturn(
        120,
        8.2,
        startDate,
        maturityDate
      ),
      status: "ACTIVE",
      notes: "Aporte mensual sugerido: $120.00",
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function useInvestments(userId: string, supabaseConfigured: boolean) {
  const [investments, setInvestments] = useState<InvestmentInstrument[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [monthlyInvestmentTarget, setMonthlyInvestmentTarget] = useState<number>(
    INVESTMENT_MONTHLY_SPLIT.totalMonthlyTarget
  );
  const [monthlyFrozenTarget, setMonthlyFrozenTarget] = useState<number>(
    DEFAULT_BUDGET_NUMBERS.frozenFamily
  );
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);

    if (!supabaseConfigured) {
      const rawAccounts = window.localStorage.getItem(PREVIEW_ACCOUNTS_KEY);
      const previewAccounts: Account[] = rawAccounts
        ? (JSON.parse(rawAccounts) as Account[])
        : [];

      const rawInvestments = window.localStorage.getItem(
        PREVIEW_INVESTMENTS_KEY
      );
      let previewInvestments: InvestmentInstrument[];
      if (rawInvestments) {
        previewInvestments = JSON.parse(
          rawInvestments
        ) as InvestmentInstrument[];
      } else {
        previewInvestments = buildDefaultPreviewInvestments(userId);
        window.localStorage.setItem(
          PREVIEW_INVESTMENTS_KEY,
          JSON.stringify(previewInvestments)
        );
      }

      setAccounts(previewAccounts);
      setInvestments(previewInvestments);
      setLoading(false);
      return;
    }

    try {
      const [fetchedInvestments, fetchedAccounts, targets] = await Promise.all([
        fetchInvestments(),
        fetchAccounts(),
        fetchProfileTargets(userId),
      ]);
      setInvestments(fetchedInvestments);
      setAccounts(fetchedAccounts);
      setMonthlyInvestmentTarget(targets.monthlyInvestmentTarget);
      setMonthlyFrozenTarget(targets.monthlyFrozenTarget);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "No se pudieron cargar las inversiones."
      );
    } finally {
      setLoading(false);
    }
  }, [supabaseConfigured, userId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCreateInvestment = useCallback(
    async (input: InvestmentFormInput) => {
      if (!supabaseConfigured) {
        const now = new Date().toISOString();
        const projectedReturn = calculateProjectedReturn(
          input.principalInvested,
          input.annualYieldRate,
          input.startDate,
          input.maturityDate ?? null
        );
        const created: InvestmentInstrument = {
          id: `preview-inv-${crypto.randomUUID()}`,
          userId,
          accountId: input.accountId ? input.accountId : null,
          name: input.name,
          instrumentType: input.instrumentType,
          principalInvested: roundCurrency(input.principalInvested),
          annualYieldRate: Number(input.annualYieldRate.toFixed(4)),
          startDate: input.startDate,
          maturityDate: input.maturityDate ?? null,
          projectedReturn,
          status: input.status,
          notes: input.notes ? input.notes : null,
          createdAt: now,
          updatedAt: now,
        };
        const next = [created, ...investments];
        setInvestments(next);
        window.localStorage.setItem(
          PREVIEW_INVESTMENTS_KEY,
          JSON.stringify(next)
        );
        return;
      }

      await createInvestment(userId, input);
      await loadData();
    },
    [investments, loadData, supabaseConfigured, userId]
  );

  const handleUpdateInvestment = useCallback(
    async (investmentId: string, input: InvestmentFormInput) => {
      if (!supabaseConfigured) {
        const now = new Date().toISOString();
        const projectedReturn = calculateProjectedReturn(
          input.principalInvested,
          input.annualYieldRate,
          input.startDate,
          input.maturityDate ?? null
        );
        const next = investments.map((item) =>
          item.id === investmentId
            ? {
                ...item,
                accountId: input.accountId ? input.accountId : null,
                name: input.name,
                instrumentType: input.instrumentType,
                principalInvested: roundCurrency(input.principalInvested),
                annualYieldRate: Number(input.annualYieldRate.toFixed(4)),
                startDate: input.startDate,
                maturityDate: input.maturityDate ?? null,
                projectedReturn,
                status: input.status,
                notes: input.notes ? input.notes : null,
                updatedAt: now,
              }
            : item
        );
        setInvestments(next);
        window.localStorage.setItem(
          PREVIEW_INVESTMENTS_KEY,
          JSON.stringify(next)
        );
        return;
      }

      await updateInvestment(investmentId, input);
      await loadData();
    },
    [investments, loadData, supabaseConfigured]
  );

  const handleDeleteInvestment = useCallback(
    async (investmentId: string) => {
      if (!supabaseConfigured) {
        const next = investments.filter((item) => item.id !== investmentId);
        setInvestments(next);
        window.localStorage.setItem(
          PREVIEW_INVESTMENTS_KEY,
          JSON.stringify(next)
        );
        return;
      }

      await deleteInvestment(investmentId);
      await loadData();
    },
    [investments, loadData, supabaseConfigured]
  );

  return {
    investments,
    accounts,
    monthlyInvestmentTarget,
    monthlyFrozenTarget,
    loading,
    errorMessage,
    createInvestment: handleCreateInvestment,
    updateInvestment: handleUpdateInvestment,
    deleteInvestment: handleDeleteInvestment,
  };
}
