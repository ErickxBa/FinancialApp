import type { Account } from "@/features/accounts/types";
import {
  applyLoanDisbursement,
  applyLoanRepayment,
  computeRepaymentProgressPercent,
  getLoanDueStatus,
  summarizeLoans,
} from "@/features/loans/utils/loanMath";

function makeAccount(overrides: Partial<Account>): Account {
  return {
    id: "acc-savings",
    userId: "user-1",
    name: "Ahorro Principal",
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

describe("Personal loans disbursement, partial repayments, and overpayment guard", () => {
  it("deducts principal from source account and transitions ACTIVE -> PARTIAL -> PAID", () => {
    const savingsAccount = makeAccount({ id: "acc-savings", balance: 200 });
    const deunaAccount = makeAccount({
      id: "acc-deuna",
      accountType: "DIGITAL_WALLET",
      institution: "Deuna!",
      balance: 20,
    });

    // Step 1: Disburse $80.00 loan
    const disbursed = applyLoanDisbursement({
      accounts: [savingsAccount, deunaAccount],
      loans: [],
      newLoan: {
        id: "loan-1",
        userId: "user-1",
        sourceAccountId: savingsAccount.id,
        borrowerName: "Carlos Pérez",
        principalAmount: 80,
        loanDate: "2026-12-01",
        dueDate: "2026-12-20",
        notes: "Emergencia familiar",
        createdAt: "2026-12-01T00:00:00.000Z",
        updatedAt: "2026-12-01T00:00:00.000Z",
      },
    });

    expect(disbursed.accounts[0]?.balance).toBe(120);
    expect(disbursed.createdLoan.status).toBe("ACTIVE");
    expect(disbursed.createdLoan.remainingBalance).toBe(80);

    // Step 2: First partial repayment of $30.00 into Deuna!
    const afterFirstAbono = applyLoanRepayment({
      accounts: disbursed.accounts,
      loans: disbursed.loans,
      loanId: "loan-1",
      targetAccountId: deunaAccount.id,
      repaymentAmount: 30,
    });

    expect(afterFirstAbono.updatedLoan.status).toBe("PARTIAL");
    expect(afterFirstAbono.updatedLoan.remainingBalance).toBe(50);
    expect(
      afterFirstAbono.accounts.find((a) => a.id === deunaAccount.id)?.balance
    ).toBe(50);
    expect(
      computeRepaymentProgressPercent(
        afterFirstAbono.updatedLoan.principalAmount,
        afterFirstAbono.updatedLoan.remainingBalance
      )
    ).toBe(37.5);

    // Step 3: Prevent overpayment ($50.01 > $50.00 remaining)
    expect(() =>
      applyLoanRepayment({
        accounts: afterFirstAbono.accounts,
        loans: afterFirstAbono.loans,
        loanId: "loan-1",
        targetAccountId: savingsAccount.id,
        repaymentAmount: 50.01,
      })
    ).toThrow("El abono no puede superar el saldo pendiente por cobrar.");

    // Step 4: Final repayment of $50.00 into savings account -> PAID
    const afterFinalAbono = applyLoanRepayment({
      accounts: afterFirstAbono.accounts,
      loans: afterFirstAbono.loans,
      loanId: "loan-1",
      targetAccountId: savingsAccount.id,
      repaymentAmount: 50,
    });

    expect(afterFinalAbono.updatedLoan.status).toBe("PAID");
    expect(afterFinalAbono.updatedLoan.remainingBalance).toBe(0);
    expect(
      afterFinalAbono.accounts.find((a) => a.id === savingsAccount.id)?.balance
    ).toBe(170);

    // Step 5: Prevent additional repayments once PAID
    expect(() =>
      applyLoanRepayment({
        accounts: afterFinalAbono.accounts,
        loans: afterFinalAbono.loans,
        loanId: "loan-1",
        targetAccountId: savingsAccount.id,
        repaymentAmount: 1,
      })
    ).toThrow("Este préstamo ya fue pagado en su totalidad.");
  });

  it("prevents lending more than the source account balance", () => {
    const account = makeAccount({ balance: 40 });
    expect(() =>
      applyLoanDisbursement({
        accounts: [account],
        loans: [],
        newLoan: {
          id: "loan-fail",
          userId: "user-1",
          sourceAccountId: account.id,
          borrowerName: "Ana",
          principalAmount: 45,
          loanDate: "2026-12-01",
          dueDate: null,
          notes: null,
          createdAt: "2026-12-01T00:00:00.000Z",
          updatedAt: "2026-12-01T00:00:00.000Z",
        },
      })
    ).toThrow("Saldo insuficiente en la cuenta de origen para otorgar el préstamo.");
  });

  it("summarizes receivable assets separately from paid loans and evaluates due dates", () => {
    const savings = makeAccount({ balance: 500 });
    const first = applyLoanDisbursement({
      accounts: [savings],
      loans: [],
      newLoan: {
        id: "l1",
        userId: "user-1",
        sourceAccountId: savings.id,
        borrowerName: "Luis",
        principalAmount: 100,
        loanDate: "2026-12-01",
        dueDate: "2026-12-10",
        notes: null,
        createdAt: "2026-12-01T00:00:00.000Z",
        updatedAt: "2026-12-01T00:00:00.000Z",
      },
    });
    const second = applyLoanDisbursement({
      accounts: first.accounts,
      loans: first.loans,
      newLoan: {
        id: "l2",
        userId: "user-1",
        sourceAccountId: savings.id,
        borrowerName: "María",
        principalAmount: 50,
        loanDate: "2026-12-01",
        dueDate: null,
        notes: null,
        createdAt: "2026-12-01T00:00:00.000Z",
        updatedAt: "2026-12-01T00:00:00.000Z",
      },
    });
    const paidSecond = applyLoanRepayment({
      accounts: second.accounts,
      loans: second.loans,
      loanId: "l2",
      targetAccountId: savings.id,
      repaymentAmount: 50,
    });

    const summary = summarizeLoans(paidSecond.loans);
    expect(summary).toEqual({
      totalReceivableBalance: 100,
      totalPrincipalLent: 150,
      totalRecoveredAmount: 50,
      activeOrPartialCount: 1,
      paidCount: 1,
    });

    expect(
      getLoanDueStatus("2026-12-10", "ACTIVE", new Date(2026, 11, 7)).tone
    ).toBe("vault");
    expect(
      getLoanDueStatus("2026-12-05", "ACTIVE", new Date(2026, 11, 7)).tone
    ).toBe("danger");
    expect(
      getLoanDueStatus("2026-12-05", "PAID", new Date(2026, 11, 7)).label
    ).toBe("Saldado");
  });
});
