import {
  applyExpenseToState,
  isUndoWindowActive,
  revertExpenseFromState,
} from "@backend/domain/undo.engine";
import type { Account, ExpenseTransaction } from "@shared/types";

describe("5-second Undo transaction reversion", () => {
  const sampleAccount: Account = {
    id: "acc-pichincha",
    userId: "user-1",
    name: "Cuenta Principal",
    accountType: "CHECKING",
    institution: "Banco Pichincha",
    balance: 265,
    interbankFee: 0.41,
    isArchived: false,
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
  };

  it("reverts a logged quick shortcut expense and restores exact account balance", () => {
    const metroExpense: ExpenseTransaction = {
      id: "tx-metro-1",
      userId: "user-1",
      accountId: sampleAccount.id,
      categoryId: "cat-essential",
      transactionType: "EXPENSE",
      amount: 0.45,
      feeAmount: 0,
      description: "Metro de Quito",
      notes: null,
      occurredAt: "2026-12-07T12:00:00.000Z",
    };

    const afterApply = applyExpenseToState([sampleAccount], [], metroExpense);
    expect(afterApply.accounts[0]?.balance).toBe(264.55);
    expect(afterApply.transactions).toHaveLength(1);

    const afterUndo = revertExpenseFromState(
      afterApply.accounts,
      afterApply.transactions,
      metroExpense.id
    );
    expect(afterUndo.revertedTransaction?.id).toBe(metroExpense.id);
    expect(afterUndo.accounts[0]?.balance).toBe(265);
    expect(afterUndo.transactions).toHaveLength(0);
  });

  it("enforces the 5-second (5000ms) Undo window strictly", () => {
    const createdAt = 1_000_000;
    expect(isUndoWindowActive(createdAt, createdAt)).toBe(true);
    expect(isUndoWindowActive(createdAt, createdAt + 4999)).toBe(true);
    expect(isUndoWindowActive(createdAt, createdAt + 5000)).toBe(false);
    expect(isUndoWindowActive(createdAt, createdAt + 6500)).toBe(false);
  });
});
