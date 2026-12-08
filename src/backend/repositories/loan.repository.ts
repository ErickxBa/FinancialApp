import {
  createLoanRpcResultSchema,
  loanRowSchema,
  repayLoanRpcResultSchema,
} from "@backend/schemas/loan.schema";
import { requireAuthenticatedServerClient } from "@backend/repositories/supabase.server";
import type {
  CreateLoanExecutionResult,
  CreateLoanFormInput,
  PersonalLoan,
  RepayLoanExecutionResult,
  RepayLoanFormInput,
} from "@shared/types";
import { roundCurrency } from "@shared/utils/math";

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

export const loanRepository = {
  async list(): Promise<PersonalLoan[]> {
    const { supabase } = await requireAuthenticatedServerClient();
    const { data, error } = await supabase
      .from("loans")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      throw new Error("No se pudieron cargar los préstamos.");
    }

    return (data ?? []).map(mapLoanRow);
  },

  async createLoanRpc(
    input: CreateLoanFormInput
  ): Promise<CreateLoanExecutionResult> {
    const { supabase } = await requireAuthenticatedServerClient();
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

    const parsed = createLoanRpcResultSchema.parse(data);
    return {
      loanId: parsed.loan_id,
      transactionId: parsed.transaction_id,
      sourceAccountId: parsed.source_account_id,
      sourceNewBalance: roundCurrency(parsed.source_new_balance),
      borrowerName: parsed.borrower_name,
      principalAmount: roundCurrency(parsed.principal_amount),
      remainingBalance: roundCurrency(parsed.remaining_balance),
      status: parsed.status,
    };
  },

  async recordRepaymentRpc(
    input: RepayLoanFormInput
  ): Promise<RepayLoanExecutionResult> {
    const { supabase } = await requireAuthenticatedServerClient();
    const { data, error } = await supabase.rpc("record_loan_repayment", {
      p_loan_id: input.loanId,
      p_target_account_id: input.targetAccountId,
      p_repayment_amount: roundCurrency(input.repaymentAmount),
      p_notes: input.notes ? input.notes : null,
    });

    if (error) {
      throw new Error(error.message || "No se pudo registrar el abono.");
    }

    const parsed = repayLoanRpcResultSchema.parse(data);
    return {
      loanId: parsed.loan_id,
      transactionId: parsed.transaction_id,
      targetAccountId: parsed.target_account_id,
      targetNewBalance: roundCurrency(parsed.target_new_balance),
      repaymentAmount: roundCurrency(parsed.repayment_amount),
      remainingBalance: roundCurrency(parsed.remaining_balance),
      status: parsed.status,
    };
  },
};
