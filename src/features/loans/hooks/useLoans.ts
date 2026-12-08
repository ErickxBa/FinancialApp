"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchAccounts } from "@/features/accounts/services/accountService";
import type { Account } from "@/features/accounts/types";
import {
  createPersonalLoan,
  fetchLoans,
  recordLoanRepayment,
} from "@/features/loans/services/loanService";
import {
  applyLoanDisbursement,
  applyLoanRepayment,
} from "@/features/loans/utils/loanMath";
import type {
  CreateLoanFormInput,
  PersonalLoan,
  RepayLoanFormInput,
} from "@/features/loans/types";
import {
  PREVIEW_ACCOUNTS_KEY,
  useQuickExpense,
} from "@/features/transactions/hooks/useQuickExpenseContext";

const PREVIEW_LOANS_KEY = "financialapp_preview_loans_v1";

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
      const [fetchedLoans, fetchedAccounts] = await Promise.all([
        fetchLoans(),
        fetchAccounts(),
      ]);
      setLoans(fetchedLoans);
      setAccounts(fetchedAccounts);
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

      await createPersonalLoan(input);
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

      const rpcRes = await recordLoanRepayment(input);
      notifyDataChanged();
      await loadData();
      return rpcRes;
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
