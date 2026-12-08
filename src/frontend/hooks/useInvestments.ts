"use client";

import { useCallback, useEffect, useState } from "react";
import { calculateProjectedReturn } from "@backend/domain/investment.engine";
import { apiRequest } from "@frontend/lib/api-client";
import {
  PREVIEW_ACCOUNTS_KEY,
  PREVIEW_INVESTMENTS_KEY,
  buildDefaultPreviewInvestments,
} from "@frontend/lib/preview-defaults";
import {
  DEFAULT_BUDGET_NUMBERS,
  INVESTMENT_MONTHLY_SPLIT,
} from "@shared/constants/finance.constants";
import type {
  Account,
  InvestmentFormInput,
  InvestmentInstrument,
} from "@shared/types";
import { roundCurrency } from "@shared/utils/math";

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
      const data = await apiRequest<{
        investments: InvestmentInstrument[];
        accounts: Account[];
        monthlyInvestmentTarget: number;
        monthlyFrozenTarget: number;
      }>("/api/investments");
      setInvestments(data.investments);
      setAccounts(data.accounts);
      setMonthlyInvestmentTarget(data.monthlyInvestmentTarget);
      setMonthlyFrozenTarget(data.monthlyFrozenTarget);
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

      await apiRequest("/api/investments", {
        method: "POST",
        body: JSON.stringify(input),
      });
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

      await apiRequest(`/api/investments/${investmentId}`, {
        method: "PATCH",
        body: JSON.stringify(input),
      });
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

      await apiRequest(`/api/investments/${investmentId}`, {
        method: "DELETE",
      });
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
