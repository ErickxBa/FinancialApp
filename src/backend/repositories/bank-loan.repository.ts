import { simulateAmortizationSchedule } from "@backend/domain/loan-amortization.engine";
import { requireAuthenticatedServerClient } from "@backend/repositories/supabase.server";
import { bankLoanRowSchema } from "@backend/schemas/bank-loan.schema";
import type {
  BankLoan,
  CreateBankLoanInput,
  PayBankLoanInstallmentInput,
} from "@shared/types";
import { roundCurrency } from "@shared/utils/math";

function mapRow(raw: unknown): BankLoan {
  const row = bankLoanRowSchema.parse(raw);
  return {
    id: row.id,
    userId: row.user_id,
    bankName: row.bank_name,
    purpose: row.purpose,
    principalAmount: roundCurrency(row.principal_amount),
    annualInterestRate: Number(row.annual_interest_rate),
    termMonths: row.term_months,
    amortizationSystem: row.amortization_system,
    monthlyInstallment: roundCurrency(row.monthly_installment),
    remainingPrincipal: roundCurrency(row.remaining_principal),
    installmentsPaid: row.installments_paid,
    nextDueDate: row.next_due_date,
    status: row.status,
    createdAt: row.created_at,
  };
}

export const bankLoanRepository = {
  async listBankLoans(): Promise<BankLoan[]> {
    const { supabase } = await requireAuthenticatedServerClient();
    const { data, error } = await supabase
      .from("bank_loans")
      .select("*")
      .order("status", { ascending: true })
      .order("next_due_date", { ascending: true });

    if (error) {
      throw new Error("No se pudieron cargar los créditos bancarios.");
    }

    return (data ?? []).map(mapRow);
  },

  async createBankLoan(input: CreateBankLoanInput): Promise<BankLoan> {
    const { supabase, userId } = await requireAuthenticatedServerClient();
    const sim = simulateAmortizationSchedule({
      principalAmount: input.principalAmount,
      annualInterestRate: input.annualInterestRate,
      termMonths: input.termMonths,
      system: input.amortizationSystem,
    });

    const { data, error } = await supabase
      .from("bank_loans")
      .insert({
        user_id: userId,
        bank_name: input.bankName,
        purpose: input.purpose,
        principal_amount: roundCurrency(input.principalAmount),
        annual_interest_rate: input.annualInterestRate,
        term_months: input.termMonths,
        amortization_system: input.amortizationSystem,
        monthly_installment: sim.firstInstallment,
        remaining_principal: roundCurrency(input.principalAmount),
        installments_paid: 0,
        next_due_date: input.nextDueDate,
        status: "ACTIVE",
      })
      .select("*")
      .single();

    if (error || !data) {
      throw new Error("No se pudo registrar el crédito bancario.");
    }

    return mapRow(data);
  },

  async payInstallment(input: PayBankLoanInstallmentInput): Promise<unknown> {
    const { supabase } = await requireAuthenticatedServerClient();
    const { data, error } = await supabase.rpc("pay_bank_loan_installment", {
      p_loan_id: input.loanId,
      p_account_id: input.accountId,
      p_total_amount: roundCurrency(input.totalAmount),
      p_principal_amount: roundCurrency(input.principalAmount),
      p_interest_amount: roundCurrency(input.interestAmount),
    });

    if (error) {
      throw new Error(error.message || "No se pudo pagar la cuota del crédito.");
    }

    return data;
  },
};
