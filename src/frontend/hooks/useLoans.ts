"use client";

import { useCallback, useEffect, useState } from "react";
import {
  applyLoanDisbursement,
  applyLoanRepayment,
} from "@backend/domain/loan.engine";
import { apiRequest } from "@frontend/lib/api-client";
import {
  PREVIEW_ACCOUNTS_KEY,
  PREVIEW_LOANS_KEY,
} from "@frontend/lib/preview-defaults";
import { useQuickExpense } from "@frontend/providers/QuickExpenseProvider";
import type {
  Account,
  CreateLoanFormInput,
  PersonalLoan,
  RepayLoanFormInput,
} from "@shared/types";

export function useLoans(userId: string, supabaseConfigured: boolean) {
  const { notifyDataChanged, accounts: contextAccounts } = useQuickExpense();
  const [loans, setLoans] = useState<PersonalLoan[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);

    if (!supabaseConfigured) {
      const rawAccounts = window.localStorage.getItem(PREVIEW_ACCOUNTS_KEY);
      const previewAccounts: Account[] = rawAccounts
        ? (JSON.parse(rawAccounts) as Account[])
        : contextAccounts;

      const rawLoans = window.localStorage.getItem(PREVIEW_LOANS_KEY);
      const previewLoans: PersonalLoan[] = rawLoans
        ? (JSON.parse(rawLoans) as PersonalLoan[])
        : [];

      setAccounts(previewAccounts);
      setLoans(previewLoans);
      setLoading(false);
      return;
    }

    try {
      const data = await apiRequest<{
        loans: PersonalLoan[];
        accounts: Account[];
      }>("/api/loans");
      setLoans(data.loans);
      setAccounts(data.accounts);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "No se pudieron cargar los préstamos."
      );
    } finally {
      setLoading(false);
    }
  }, [contextAccounts, supabaseConfigured]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCreateLoan = useCallback(
    async (input: CreateLoanFormInput) => {
      if (!supabaseConfigured) {
        const now = new Date().toISOString();
        const result = applyLoanDisbursement({
          accounts,
          loans,
          newLoan: {
            id: `preview-loan-${crypto.randomUUID()}`,
            userId,
            sourceAccountId: input.sourceAccountId,
            borrowerName: input.borrowerName,
            principalAmount: input.principalAmount,
            loanDate: input.loanDate,
            dueDate: input.dueDate ?? null,
            notes: input.notes ? input.notes : null,
            createdAt: now,
            updatedAt: now,
          },
        });

        window.localStorage.setItem(
          PREVIEW_ACCOUNTS_KEY,
          JSON.stringify(result.accounts)
        );
        window.localStorage.setItem(
          PREVIEW_LOANS_KEY,
          JSON.stringify(result.loans)
        );
        setAccounts(result.accounts);
        setLoans(result.loans);
        notifyDataChanged();
        return;
      }

      await apiRequest("/api/loans", {
        method: "POST",
        body: JSON.stringify(input),
      });
      notifyDataChanged();
      await loadData();
    },
    [accounts, loadData, loans, notifyDataChanged, supabaseConfigured, userId]
  );

  const handleRecordRepayment = useCallback(
    async (input: RepayLoanFormInput) => {
      if (!supabaseConfigured) {
        const result = applyLoanRepayment({
          accounts,
          loans,
          loanId: input.loanId,
          targetAccountId: input.targetAccountId,
          repaymentAmount: input.repaymentAmount,
        });

        window.localStorage.setItem(
          PREVIEW_ACCOUNTS_KEY,
          JSON.stringify(result.accounts)
        );
        window.localStorage.setItem(
          PREVIEW_LOANS_KEY,
          JSON.stringify(result.loans)
        );
        setAccounts(result.accounts);
        setLoans(result.loans);
        notifyDataChanged();
        return result.updatedLoan;
      }

      const res = await apiRequest(`/api/loans/${input.loanId}/repay`, {
        method: "POST",
        body: JSON.stringify({
          targetAccountId: input.targetAccountId,
          repaymentAmount: input.repaymentAmount,
          notes: input.notes,
        }),
      });
      notifyDataChanged();
      await loadData();
      return res;
    },
    [accounts, loadData, loans, notifyDataChanged, supabaseConfigured]
  );

  return {
    loans,
    accounts,
    loading,
    errorMessage,
    createLoan: handleCreateLoan,
    recordRepayment: handleRecordRepayment,
  };
}
