import {
  computeCompleteNetWorth,
  computeProjectRoiPercent,
} from "@backend/domain/net-worth.engine";
import type {
  Account,
  BankLoan,
  InvestmentInstrument,
  PersonalLoan,
} from "@shared/types";

function makeAccount(overrides: Partial<Account>): Account {
  return {
    id: "a1",
    userId: "u1",
    name: "Cuenta",
    accountType: "CHECKING",
    institution: "Banco Pichincha",
    balance: 0,
    interbankFee: 0.41,
    isArchived: false,
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("Complete Net Worth & Project ROI engine", () => {
  it("computes project ROI percentage accurately", () => {
    expect(computeProjectRoiPercent(200, 50)).toBe(25);
    expect(computeProjectRoiPercent(0, 50)).toBe(0);
  });

  it("sums all asset buckets and subtracts remaining bank debt principal", () => {
    const accounts: Account[] = [
      makeAccount({ id: "1", accountType: "CHECKING", balance: 300 }),
      makeAccount({ id: "2", accountType: "FLEXIBLE_SAVINGS", balance: 100 }),
      makeAccount({ id: "3", accountType: "FROZEN_SAVINGS", balance: 10 }),
    ];

    const investments: InvestmentInstrument[] = [
      {
        id: "i1",
        userId: "u1",
        accountId: null,
        name: "Proyecto Tienda",
        instrumentType: "CUSTOM",
        investmentCategory: "PROJECT_INVESTMENT",
        principalInvested: 100,
        annualYieldRate: 0,
        profitEarned: 25,
        startDate: "2026-12-01",
        maturityDate: null,
        projectedReturn: 0,
        status: "ACTIVE",
        notes: null,
        createdAt: "2026-12-01T00:00:00.000Z",
        updatedAt: "2026-12-01T00:00:00.000Z",
      },
      {
        id: "i2",
        userId: "u1",
        accountId: null,
        name: "Garantía PeiGo",
        instrumentType: "FIXED_TERM",
        investmentCategory: "CREDIT_COLLATERAL",
        principalInvested: 150,
        annualYieldRate: 0,
        creditLimitGranted: 150,
        isCollateralLocked: true,
        startDate: "2026-12-01",
        maturityDate: null,
        projectedReturn: 0,
        status: "ACTIVE",
        notes: null,
        createdAt: "2026-12-01T00:00:00.000Z",
        updatedAt: "2026-12-01T00:00:00.000Z",
      },
    ];

    const personalLoans: PersonalLoan[] = [
      {
        id: "pl-1",
        userId: "u1",
        sourceAccountId: "1",
        borrowerName: "Carlos",
        principalAmount: 60,
        remainingBalance: 40,
        loanDate: "2026-12-01",
        dueDate: null,
        status: "PARTIAL",
        notes: null,
        createdAt: "2026-12-01T00:00:00.000Z",
        updatedAt: "2026-12-01T00:00:00.000Z",
      },
    ];

    const bankLoans: BankLoan[] = [
      {
        id: "bl-1",
        userId: "u1",
        bankName: "Banco Pichincha",
        purpose: "Consumo",
        principalAmount: 500,
        annualInterestRate: 12,
        termMonths: 12,
        amortizationSystem: "GERMAN",
        monthlyInstallment: 46.67,
        remainingPrincipal: 400,
        installmentsPaid: 2,
        nextDueDate: "2027-01-05",
        status: "ACTIVE",
        createdAt: "2026-12-01T00:00:00.000Z",
      },
    ];

    const result = computeCompleteNetWorth({
      accounts,
      investments,
      personalLoans,
      bankLoans,
    });

    expect(result).toEqual({
      liquidAccounts: 300,
      flexibleSavings: 100,
      frozenFamilySavings: 10,
      projectInvestments: 125,
      creditCollateral: 150,
      personalLoansReceivable: 40,
      totalAssets: 725,
      remainingBankDebtPrincipal: 400,
      netWorth: 325,
    });
  });
});
