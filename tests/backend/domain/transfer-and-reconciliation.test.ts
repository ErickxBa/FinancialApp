import { calculateReconciliationDelta } from "@backend/domain/reconciliation.engine";
import {
  calculateInterbankFee,
  calculateTransferBreakdown,
  summarizeAccountBalances,
} from "@backend/domain/transfer.rules";
import type { Account } from "@shared/types";

function makeAccount(overrides: Partial<Account>): Account {
  return {
    id: "acc-1",
    userId: "user-1",
    name: "Cuenta Principal",
    accountType: "CHECKING",
    institution: "Banco Pichincha",
    balance: 200,
    interbankFee: 0.41,
    isArchived: false,
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("Interbank fee detection and transfer breakdown", () => {
  it("applies $0.41 fee between different CHECKING institutions", () => {
    const pichincha = makeAccount({
      accountType: "CHECKING",
      institution: "Banco Pichincha",
      interbankFee: 0.41,
    });
    const bolivariano = makeAccount({
      id: "acc-2",
      accountType: "CHECKING",
      institution: "Banco Bolivariano",
    });

    expect(calculateInterbankFee(pichincha, bolivariano)).toBe(0.41);

    const breakdown = calculateTransferBreakdown(pichincha, bolivariano, 50);
    expect(breakdown).toEqual({
      amount: 50,
      feeAmount: 0.41,
      totalDebited: 50.41,
      isInterbankFeeApplied: true,
    });
  });

  it("applies $0.00 fee for internal transfers within the same bank", () => {
    const pichinchaMain = makeAccount({
      accountType: "CHECKING",
      institution: "Banco Pichincha",
    });
    const pichinchaSecondary = makeAccount({
      id: "acc-2",
      accountType: "CHECKING",
      institution: "  banco pichincha ",
    });

    expect(calculateInterbankFee(pichinchaMain, pichinchaSecondary)).toBe(0);

    const breakdown = calculateTransferBreakdown(
      pichinchaMain,
      pichinchaSecondary,
      100
    );
    expect(breakdown).toEqual({
      amount: 100,
      feeAmount: 0,
      totalDebited: 100,
      isInterbankFeeApplied: false,
    });
  });

  it("applies $0.00 fee for DIGITAL_WALLET (Deuna!) and CASH transfers", () => {
    const pichincha = makeAccount({
      accountType: "CHECKING",
      institution: "Banco Pichincha",
      interbankFee: 0.41,
    });
    const deuna = makeAccount({
      id: "acc-deuna",
      accountType: "DIGITAL_WALLET",
      institution: "Deuna!",
      interbankFee: 0,
    });
    const cash = makeAccount({
      id: "acc-cash",
      accountType: "CASH",
      institution: "Efectivo",
      interbankFee: 0,
    });

    expect(calculateInterbankFee(pichincha, deuna)).toBe(0);
    expect(calculateInterbankFee(deuna, pichincha)).toBe(0);
    expect(calculateInterbankFee(pichincha, cash)).toBe(0);
    expect(calculateInterbankFee(deuna, cash)).toBe(0);
  });

  it("supports custom configured interbank fee when transferring between distinct banks", () => {
    const source = makeAccount({
      accountType: "CHECKING",
      institution: "Banco Guayaquil",
      interbankFee: 0.45,
    });
    const target = makeAccount({
      id: "acc-2",
      accountType: "CHECKING",
      institution: "Produbanco",
    });

    const breakdown = calculateTransferBreakdown(source, target, 25.33);
    expect(breakdown.feeAmount).toBe(0.45);
    expect(breakdown.totalDebited).toBe(25.78);
  });
});

describe("Checkpoint balance reconciliation math", () => {
  it("computes positive reconciliation delta accurately", () => {
    const result = calculateReconciliationDelta(120.15, 135.5);
    expect(result).toEqual({
      previousBalance: 120.15,
      realBalance: 135.5,
      delta: 15.35,
      hasDifference: true,
    });
  });

  it("computes negative reconciliation delta accurately without float drift", () => {
    const result = calculateReconciliationDelta(100.3, 99.89);
    expect(result).toEqual({
      previousBalance: 100.3,
      realBalance: 99.89,
      delta: -0.41,
      hasDifference: true,
    });
  });

  it("reports no difference when balances match", () => {
    const result = calculateReconciliationDelta(265.0, 265.0);
    expect(result).toEqual({
      previousBalance: 265,
      realBalance: 265,
      delta: 0,
      hasDifference: false,
    });
  });
});

describe("Account balance summarization", () => {
  it("separates operable liquidity from frozen and investment vaults", () => {
    const accounts: Account[] = [
      makeAccount({ id: "1", accountType: "CHECKING", balance: 265 }),
      makeAccount({ id: "2", accountType: "DIGITAL_WALLET", balance: 75 }),
      makeAccount({ id: "3", accountType: "CASH", balance: 50 }),
      makeAccount({ id: "4", accountType: "FROZEN_SAVINGS", balance: 10 }),
      makeAccount({ id: "5", accountType: "INVESTMENT_VAULT", balance: 200 }),
      makeAccount({
        id: "6",
        accountType: "CHECKING",
        balance: 999,
        isArchived: true,
      }),
    ];

    expect(summarizeAccountBalances(accounts)).toEqual({
      operableLiquidity: 390,
      frozenTotal: 10,
      investmentTotal: 200,
      netWorthTotal: 600,
    });
  });
});
