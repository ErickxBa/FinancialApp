"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { simulateAmortizationSchedule } from "@backend/domain/loan-amortization.engine";
import { apiRequest } from "@frontend/lib/api-client";
import { PREVIEW_ACCOUNTS_KEY } from "@frontend/lib/preview-defaults";
import { useQuickExpense } from "@frontend/providers/QuickExpenseProvider";
import type {
  Account,
  BankLoan,
  CreateBankLoanInput,
  PayBankLoanInstallmentInput,
} from "@shared/types";
import { roundCurrency, subtractCurrency, sumCurrency } from "@shared/utils/math";

const PREVIEW_BANK_LOANS_KEY = "financialapp_preview_bank_loans";

export function useBankLoans(userId: string, supabaseConfigured: boolean) {
  const { notifyDataChanged, accounts: contextAccounts } = useQuickExpense();
  const [bankLoans, setBankLoans] = useState<BankLoan[]>([]);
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

      const rawLoans = window.localStorage.getItem(PREVIEW_BANK_LOANS_KEY);
      const previewLoans: BankLoan[] = rawLoans
        ? (JSON.parse(rawLoans) as BankLoan[])
        : [];

      setAccounts(previewAccounts);
      setBankLoans(previewLoans);
      setLoading(false);
      return;
    }

    try {
      const data = await apiRequest<{
        bankLoans: BankLoan[];
        accounts: Account[];
      }>("/api/bank-loans");
      setBankLoans(data.bankLoans);
      setAccounts(data.accounts);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "No se pudieron cargar los créditos bancarios."
      );
    } finally {
      setLoading(false);
    }
  }, [contextAccounts, supabaseConfigured]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const activeMonthlyInstallments = useMemo(
    () =>
      sumCurrency(
        bankLoans
          .filter((l) => l.status === "ACTIVE")
          .map((l) => l.monthlyInstallment)
      ),
    [bankLoans]
  );

  const createBankLoan = useCallback(
    async (input: CreateBankLoanInput) => {
      if (!supabaseConfigured) {
        const sim = simulateAmortizationSchedule({
          principalAmount: input.principalAmount,
          annualInterestRate: input.annualInterestRate,
          termMonths: input.termMonths,
          system: input.amortizationSystem,
        });
        const newLoan: BankLoan = {
          id: crypto.randomUUID(),
          userId,
          bankName: input.bankName,
          purpose: input.purpose,
          principalAmount: roundCurrency(input.principalAmount),
          annualInterestRate: input.annualInterestRate,
          termMonths: input.termMonths,
          amortizationSystem: input.amortizationSystem,
          monthlyInstallment: sim.firstInstallment,
          remainingPrincipal: roundCurrency(input.principalAmount),
          installmentsPaid: 0,
          nextDueDate: input.nextDueDate,
          status: "ACTIVE",
          createdAt: new Date().toISOString(),
        };
        const next = [newLoan, ...bankLoans];
        setBankLoans(next);
        window.localStorage.setItem(
          PREVIEW_BANK_LOANS_KEY,
          JSON.stringify(next)
        );
        return;
      }

      await apiRequest("/api/bank-loans", {
        method: "POST",
        body: JSON.stringify(input),
      });
      await loadData();
    },
    [bankLoans, loadData, supabaseConfigured, userId]
  );

  const payInstallment = useCallback(
    async (input: PayBankLoanInstallmentInput) => {
      if (!supabaseConfigured) {
        const nextAccounts = accounts.map((acc) =>
          acc.id === input.accountId
            ? {
                ...acc,
                balance: subtractCurrency(acc.balance, input.totalAmount),
              }
            : acc
        );
        const nextLoans = bankLoans.map((loan) => {
          if (loan.id !== input.loanId) {
            return loan;
          }
          const nextRemaining = Math.max(
            0,
            subtractCurrency(loan.remainingPrincipal, input.principalAmount)
          );
          return {
            ...loan,
            remainingPrincipal: nextRemaining,
            installmentsPaid: loan.installmentsPaid + 1,
            status: nextRemaining <= 0 ? ("PAID_OFF" as const) : ("ACTIVE" as const),
          };
        });
        setAccounts(nextAccounts);
        setBankLoans(nextLoans);
        window.localStorage.setItem(
          PREVIEW_ACCOUNTS_KEY,
          JSON.stringify(nextAccounts)
        );
        window.localStorage.setItem(
          PREVIEW_BANK_LOANS_KEY,
          JSON.stringify(nextLoans)
        );
        notifyDataChanged();
        return;
      }

      await apiRequest(`/api/bank-loans/${input.loanId}/pay`, {
        method: "POST",
        body: JSON.stringify(input),
      });
      await loadData();
      notifyDataChanged();
    },
    [accounts, bankLoans, loadData, notifyDataChanged, supabaseConfigured]
  );

  return {
    bankLoans,
    accounts,
    loading,
    errorMessage,
    activeMonthlyInstallments,
    createBankLoan,
    payInstallment,
  };
}
