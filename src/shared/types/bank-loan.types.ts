export const AMORTIZATION_SYSTEM_VALUES = ["FRENCH", "GERMAN"] as const;

export type AmortizationSystem = (typeof AMORTIZATION_SYSTEM_VALUES)[number];

export const AMORTIZATION_SYSTEM_LABELS: Record<AmortizationSystem, string> = {
  FRENCH: "Sistema Francés (Cuota fija)",
  GERMAN: "Sistema Alemán (Capital fijo)",
};

export const BANK_LOAN_STATUS_VALUES = ["ACTIVE", "PAID_OFF"] as const;

export type BankLoanStatus = (typeof BANK_LOAN_STATUS_VALUES)[number];

export const BANK_LOAN_STATUS_LABELS: Record<BankLoanStatus, string> = {
  ACTIVE: "Activo",
  PAID_OFF: "Pagado",
};

export type DtiHealthStatus = "SAFE" | "WARNING" | "DANGER";

export interface BankLoan {
  id: string;
  userId: string;
  bankName: string;
  purpose: string;
  principalAmount: number;
  annualInterestRate: number;
  termMonths: number;
  amortizationSystem: AmortizationSystem;
  monthlyInstallment: number;
  remainingPrincipal: number;
  installmentsPaid: number;
  nextDueDate: string;
  status: BankLoanStatus;
  createdAt: string;
}

export interface BankLoanInstallment {
  id: string;
  loanId: string;
  userId: string;
  installmentNumber: number;
  totalPaid: number;
  principalPaid: number;
  interestPaid: number;
  paidFromAccountId: string;
  paidAt: string;
}

export interface CreateBankLoanInput {
  bankName: string;
  purpose: string;
  principalAmount: number;
  annualInterestRate: number;
  termMonths: number;
  amortizationSystem: AmortizationSystem;
  nextDueDate: string;
}

export interface PayBankLoanInstallmentInput {
  loanId: string;
  accountId: string;
  totalAmount: number;
  principalAmount: number;
  interestAmount: number;
}

export interface AmortizationScheduleRow {
  installmentNumber: number;
  totalInstallment: number;
  principalComponent: number;
  interestComponent: number;
  remainingPrincipal: number;
}

export interface AmortizationSimulationResult {
  system: AmortizationSystem;
  firstInstallment: number;
  lastInstallment: number;
  totalInterest: number;
  totalPayable: number;
  schedule: AmortizationScheduleRow[];
}

export interface DtiCapacityResult {
  monthlyIncome: number;
  monthlyInstallments: number;
  dtiRatio: number;
  dtiPercent: number;
  maxSafeInstallment: number;
  remainingSafeCapacity: number;
  status: DtiHealthStatus;
  label: string;
}
