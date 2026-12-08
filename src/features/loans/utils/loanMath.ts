import type { Account } from "@/features/accounts/types";
import type {
  LoanDueStatus,
  LoanStatus,
  LoanSummary,
  PersonalLoan,
} from "@/features/loans/types";
import {
  addCurrency,
  clamp,
  roundCurrency,
  subtractCurrency,
  sumCurrency,
} from "@/shared/utils/math";

export function applyLoanDisbursement(params: {
  accounts: readonly Account[];
  loans: readonly PersonalLoan[];
  newLoan: Omit<PersonalLoan, "remainingBalance" | "status">;
}): {
  accounts: Account[];
  loans: PersonalLoan[];
  createdLoan: PersonalLoan;
} {
  const principal = roundCurrency(params.newLoan.principalAmount);
  if (principal <= 0) {
    throw new Error("El monto prestado debe ser mayor a cero.");
  }

  const source = params.accounts.find(
    (acc) => acc.id === params.newLoan.sourceAccountId && !acc.isArchived
  );
  if (!source) {
    throw new Error("Cuenta de origen no encontrada o archivada.");
  }
  if (source.balance < principal) {
    throw new Error(
      "Saldo insuficiente en la cuenta de origen para otorgar el préstamo."
    );
  }

  const createdLoan: PersonalLoan = {
    ...params.newLoan,
    principalAmount: principal,
    remainingBalance: principal,
    status: "ACTIVE",
  };

  const nextAccounts = params.accounts.map((acc) =>
    acc.id === source.id
      ? { ...acc, balance: subtractCurrency(acc.balance, principal) }
      : acc
  );

  return {
    accounts: nextAccounts,
    loans: [createdLoan, ...params.loans],
    createdLoan,
  };
}

export function applyLoanRepayment(params: {
  accounts: readonly Account[];
  loans: readonly PersonalLoan[];
  loanId: string;
  targetAccountId: string;
  repaymentAmount: number;
  nowIso?: string;
}): {
  accounts: Account[];
  loans: PersonalLoan[];
  updatedLoan: PersonalLoan;
} {
  const repayment = roundCurrency(params.repaymentAmount);
  if (repayment <= 0) {
    throw new Error("El monto del abono debe ser mayor a cero.");
  }

  const loan = params.loans.find((item) => item.id === params.loanId);
  if (!loan) {
    throw new Error("Préstamo no encontrado.");
  }

  if (loan.status === "PAID" || loan.remainingBalance <= 0) {
    throw new Error("Este préstamo ya fue pagado en su totalidad.");
  }

  if (repayment > loan.remainingBalance) {
    throw new Error(
      "El abono no puede superar el saldo pendiente por cobrar."
    );
  }

  const targetAccount = params.accounts.find(
    (acc) => acc.id === params.targetAccountId && !acc.isArchived
  );
  if (!targetAccount) {
    throw new Error("Cuenta de destino no encontrada o archivada.");
  }

  const nextRemaining = subtractCurrency(loan.remainingBalance, repayment);
  const nextStatus: LoanStatus = nextRemaining === 0 ? "PAID" : "PARTIAL";

  const updatedLoan: PersonalLoan = {
    ...loan,
    remainingBalance: nextRemaining,
    status: nextStatus,
    updatedAt: params.nowIso ?? new Date().toISOString(),
  };

  const nextAccounts = params.accounts.map((acc) =>
    acc.id === targetAccount.id
      ? { ...acc, balance: addCurrency(acc.balance, repayment) }
      : acc
  );

  const nextLoans = params.loans.map((item) =>
    item.id === loan.id ? updatedLoan : item
  );

  return {
    accounts: nextAccounts,
    loans: nextLoans,
    updatedLoan,
  };
}

export function summarizeLoans(loans: readonly PersonalLoan[]): LoanSummary {
  const activeOrPartial = loans.filter((l) => l.status !== "PAID");
  const paid = loans.filter((l) => l.status === "PAID");

  const totalReceivableBalance = sumCurrency(
    activeOrPartial.map((l) => l.remainingBalance)
  );
  const totalPrincipalLent = sumCurrency(loans.map((l) => l.principalAmount));
  const totalRecoveredAmount = sumCurrency(
    loans.map((l) => subtractCurrency(l.principalAmount, l.remainingBalance))
  );

  return {
    totalReceivableBalance,
    totalPrincipalLent,
    totalRecoveredAmount,
    activeOrPartialCount: activeOrPartial.length,
    paidCount: paid.length,
  };
}

export function computeRepaymentProgressPercent(
  principalAmount: number,
  remainingBalance: number
): number {
  if (principalAmount <= 0) {
    return 0;
  }
  const recovered = subtractCurrency(principalAmount, remainingBalance);
  return roundCurrency(clamp((recovered / principalAmount) * 100, 0, 100));
}

export function getLoanDueStatus(
  dueDateIso: string | null,
  status: LoanStatus,
  referenceDate: Date = new Date()
): LoanDueStatus {
  if (status === "PAID") {
    return {
      label: "Saldado",
      tone: "growth",
      daysRemaining: null,
    };
  }

  if (!dueDateIso) {
    return {
      label: "Sin fecha límite",
      tone: "muted",
      daysRemaining: null,
    };
  }

  const todayUtcMs = Date.UTC(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const dueUtcMs = Date.parse(`${dueDateIso}T00:00:00Z`);

  if (!Number.isFinite(dueUtcMs)) {
    return {
      label: "Sin fecha límite",
      tone: "muted",
      daysRemaining: null,
    };
  }

  const daysRemaining = Math.round(
    (dueUtcMs - todayUtcMs) / (1000 * 60 * 60 * 24)
  );

  if (daysRemaining < 0) {
    const overdueDays = Math.abs(daysRemaining);
    return {
      label:
        overdueDays === 1
          ? "Vencido hace 1 día"
          : `Vencido hace ${overdueDays} días`,
      tone: "danger",
      daysRemaining,
    };
  }

  if (daysRemaining === 0) {
    return {
      label: "Vence hoy",
      tone: "danger",
      daysRemaining: 0,
    };
  }

  if (daysRemaining <= 7) {
    return {
      label:
        daysRemaining === 1 ? "Vence mañana" : `Vence en ${daysRemaining} días`,
      tone: "vault",
      daysRemaining,
    };
  }

  return {
    label: `Vence el ${dueDateIso}`,
    tone: "muted",
    daysRemaining,
  };
}
