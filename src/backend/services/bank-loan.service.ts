import { accountRepository } from "@backend/repositories/account.repository";
import { bankLoanRepository } from "@backend/repositories/bank-loan.repository";
import type {
  CreateBankLoanInput,
  PayBankLoanInstallmentInput,
} from "@shared/types";

export const bankLoanService = {
  async getBankLoansData() {
    const [bankLoans, accounts] = await Promise.all([
      bankLoanRepository.listBankLoans(),
      accountRepository.listActive(),
    ]);
    return { bankLoans, accounts };
  },

  async createBankLoan(input: CreateBankLoanInput) {
    return bankLoanRepository.createBankLoan(input);
  },

  async payInstallment(input: PayBankLoanInstallmentInput) {
    return bankLoanRepository.payInstallment(input);
  },
};
