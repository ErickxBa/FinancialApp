import { accountRepository } from "@backend/repositories/account.repository";
import { budgetRepository } from "@backend/repositories/budget.repository";
import { investmentRepository } from "@backend/repositories/investment.repository";
import type {
  Account,
  InvestmentFormInput,
  InvestmentInstrument,
} from "@shared/types";

export const investmentService = {
  async getPortfolioData(): Promise<{
    investments: InvestmentInstrument[];
    accounts: Account[];
    monthlyInvestmentTarget: number;
    monthlyFrozenTarget: number;
  }> {
    const [investments, accounts, targets] = await Promise.all([
      investmentRepository.list(),
      accountRepository.listActive(),
      budgetRepository.getProfileTargets(),
    ]);

    return {
      investments,
      accounts,
      monthlyInvestmentTarget: targets.monthlyInvestmentTarget,
      monthlyFrozenTarget: targets.monthlyFrozenTarget,
    };
  },

  async createInvestment(
    input: InvestmentFormInput
  ): Promise<InvestmentInstrument> {
    return investmentRepository.create(input);
  },

  async updateInvestment(
    investmentId: string,
    input: InvestmentFormInput
  ): Promise<InvestmentInstrument> {
    return investmentRepository.update(investmentId, input);
  },

  async deleteInvestment(investmentId: string): Promise<void> {
    return investmentRepository.remove(investmentId);
  },
};
