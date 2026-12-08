import type {
  Account,
  BankLoan,
  InvestmentInstrument,
  PersonalLoan,
} from "@shared/types";
import { roundCurrency, subtractCurrency, sumCurrency } from "@shared/utils/math";

export interface CompleteNetWorthBreakdown {
  liquidAccounts: number;
  flexibleSavings: number;
  frozenFamilySavings: number;
  projectInvestments: number;
  creditCollateral: number;
  personalLoansReceivable: number;
  totalAssets: number;
  remainingBankDebtPrincipal: number;
  netWorth: number;
}

export function computeProjectRoiPercent(
  capitalInvested: number,
  netProfitEarned: number
): number {
  if (capitalInvested <= 0) {
    return 0;
  }
  return roundCurrency((netProfitEarned / capitalInvested) * 100);
}

export function computeCompleteNetWorth(params: {
  accounts: readonly Account[];
  investments: readonly InvestmentInstrument[];
  personalLoans: readonly PersonalLoan[];
  bankLoans: readonly BankLoan[];
}): CompleteNetWorthBreakdown {
  const activeAccounts = params.accounts.filter((a) => !a.isArchived);

  const liquidAccounts = sumCurrency(
    activeAccounts
      .filter(
        (a) =>
          a.accountType === "CHECKING" ||
          a.accountType === "CASH" ||
          a.accountType === "DIGITAL_WALLET"
      )
      .map((a) => a.balance)
  );

  const flexibleSavings = sumCurrency(
    activeAccounts
      .filter((a) => a.accountType === "FLEXIBLE_SAVINGS")
      .map((a) => a.balance)
  );

  const frozenFamilySavings = sumCurrency(
    activeAccounts
      .filter((a) => a.accountType === "FROZEN_SAVINGS")
      .map((a) => a.balance)
  );

  const activeInvestments = params.investments.filter(
    (inv) => inv.status !== "CLOSED"
  );

  const projectInvestments = sumCurrency(
    activeInvestments
      .filter((inv) => inv.investmentCategory !== "CREDIT_COLLATERAL")
      .map((inv) => inv.principalInvested + (inv.profitEarned ?? 0))
  );

  const creditCollateral = sumCurrency(
    activeInvestments
      .filter((inv) => inv.investmentCategory === "CREDIT_COLLATERAL")
      .map((inv) => inv.principalInvested)
  );

  const personalLoansReceivable = sumCurrency(
    params.personalLoans
      .filter((l) => l.status !== "PAID")
      .map((l) => l.remainingBalance)
  );

  const totalAssets = sumCurrency([
    liquidAccounts,
    flexibleSavings,
    frozenFamilySavings,
    projectInvestments,
    creditCollateral,
    personalLoansReceivable,
  ]);

  const remainingBankDebtPrincipal = sumCurrency(
    params.bankLoans
      .filter((bl) => bl.status === "ACTIVE")
      .map((bl) => bl.remainingPrincipal)
  );

  const netWorth = subtractCurrency(totalAssets, remainingBankDebtPrincipal);

  return {
    liquidAccounts,
    flexibleSavings,
    frozenFamilySavings,
    projectInvestments,
    creditCollateral,
    personalLoansReceivable,
    totalAssets,
    remainingBankDebtPrincipal,
    netWorth,
  };
}
