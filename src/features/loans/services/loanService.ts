"use client";

import { createSupabaseBrowserClient } from "@/shared/lib/supabase/client";
import { roundCurrency } from "@/shared/utils/math";
import {
  createLoanRpcResultSchema,
  loanRowSchema,
  repayLoanRpcResultSchema,
  type CreateLoanFormInput,
  type PersonalLoan,
  type RepayLoanFormInput,
} from "@/features/loans/types";

function mapLoanRow(raw: unknown): PersonalLoan {
  const row = loanRowSchema.parse(raw);
  return {
    id: row.id,
    userId: row.user_id,
    sourceAccountId: row.source_account_id,
    borrowerName: row.borrower_name,
    principalAmount: roundCurrency(row.principal_amount),
    remainingBalance: roundCurrency(row.remaining_balance),
    loanDate: row.loan_date,
    dueDate: row.due_date,
    status: row.status,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function fetchLoans(): Promise<PersonalLoan[]> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("loans")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error("No se pudieron cargar los préstamos.");
  }

  return (data ?? []).map(mapLoanRow);
}

export async function createPersonalLoan(input: CreateLoanFormInput) {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase.rpc("create_personal_loan", {
    p_source_account_id: input.sourceAccountId,
    p_borrower_name: input.borrowerName,
    p_principal_amount: roundCurrency(input.principalAmount),
    p_loan_date: input.loanDate,
    p_due_date: input.dueDate ?? null,
    p_notes: input.notes ? input.notes : null,
  });

  if (error) {
    throw new Error(error.message || "No se pudo registrar el préstamo.");
  }

  return createLoanRpcResultSchema.parse(data);
}

export async function recordLoanRepayment(input: RepayLoanFormInput) {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase.rpc("record_loan_repayment", {
    p_loan_id: input.loanId,
    p_target_account_id: input.targetAccountId,
    p_repayment_amount: roundCurrency(input.repaymentAmount),
    p_notes: input.notes ? input.notes : null,
  });

  if (error) {
    throw new Error(error.message || "No se pudo registrar el abono.");
  }

  return repayLoanRpcResultSchema.parse(data);
}
