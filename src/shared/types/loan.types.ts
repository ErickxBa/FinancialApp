export const LOAN_STATUS_VALUES = ["ACTIVE", "PARTIAL", "PAID"] as const;

export type LoanStatus = (typeof LOAN_STATUS_VALUES)[number];

export const LOAN_STATUS_LABELS: Record<LoanStatus, string> = {
  ACTIVE: "Activo",
  PARTIAL: "Abono parcial",
  PAID: "Pagado",
};

export interface CreateLoanFormInput {
  sourceAccountId: string;
  borrowerName: string;
  principalAmount: number;
  loanDate: string;
  dueDate: string | null;
  notes: string;
}

export interface RepayLoanFormInput {
  loanId: string;
  targetAccountId: string;
  repaymentAmount: number;
  notes: string;
}

export interface PersonalLoan {
  id: string;
  userId: string;
  sourceAccountId: string;
  borrowerName: string;
  principalAmount: number;
  remainingBalance: number;
  loanDate: string;
  dueDate: string | null;
  status: LoanStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LoanSummary {
  totalReceivableBalance: number;
  totalPrincipalLent: number;
  totalRecoveredAmount: number;
  activeOrPartialCount: number;
  paidCount: number;
}

export interface LoanDueStatus {
  label: string;
  tone: "muted" | "vault" | "danger" | "growth";
  daysRemaining: number | null;
}

export interface CreateLoanExecutionResult {
  loanId: string;
  transactionId: string;
  sourceAccountId: string;
  sourceNewBalance: number;
  borrowerName: string;
  principalAmount: number;
  remainingBalance: number;
  status: LoanStatus;
}

export interface RepayLoanExecutionResult {
  loanId: string;
  transactionId: string;
  targetAccountId: string;
  targetNewBalance: number;
  repaymentAmount: number;
  remainingBalance: number;
  status: LoanStatus;
}
