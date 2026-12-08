import { accountRepository } from "@backend/repositories/account.repository";
import { loanRepository } from "@backend/repositories/loan.repository";
import type {
  Account,
  CreateLoanExecutionResult,
  CreateLoanFormInput,
  PersonalLoan,
  RepayLoanExecutionResult,
  RepayLoanFormInput,
} from "@shared/types";

export const loanService = {
  async getLoansData(): Promise<{
    loans: PersonalLoan[];
    accounts: Account[];
  }> {
    const [loans, accounts] = await Promise.all([
      loanRepository.list(),
      accountRepository.listActive(),
    ]);
    return { loans, accounts };
  },

  async createLoan(
    input: CreateLoanFormInput
  ): Promise<CreateLoanExecutionResult> {
    return loanRepository.createLoanRpc(input);
  },

  async recordRepayment(
    input: RepayLoanFormInput
  ): Promise<RepayLoanExecutionResult> {
    return loanRepository.recordRepaymentRpc(input);
  },
};
