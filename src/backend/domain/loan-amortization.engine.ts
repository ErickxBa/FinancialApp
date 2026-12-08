import {
  DTI_SAFE_RATIO,
  DTI_WARNING_RATIO,
  MONTHLY_INCOME,
} from "@shared/constants/finance.constants";
import type {
  AmortizationScheduleRow,
  AmortizationSimulationResult,
  AmortizationSystem,
  BankLoan,
  DtiCapacityResult,
  DtiHealthStatus,
} from "@shared/types";
import {
  addCurrency,
  roundCurrency,
  subtractCurrency,
  sumCurrency,
} from "@shared/utils/math";

export function simulateAmortizationSchedule(params: {
  principalAmount: number;
  annualInterestRate: number;
  termMonths: number;
  system: AmortizationSystem;
}): AmortizationSimulationResult {
  const principal = roundCurrency(params.principalAmount);
  const term = Math.max(1, Math.floor(params.termMonths));
  const monthlyRate = Math.max(0, params.annualInterestRate) / 100 / 12;

  const schedule: AmortizationScheduleRow[] = [];
  let remaining = principal;

  if (params.system === "FRENCH") {
    const fixedInstallment =
      monthlyRate === 0
        ? roundCurrency(principal / term)
        : roundCurrency(
            (principal * (monthlyRate * Math.pow(1 + monthlyRate, term))) /
              (Math.pow(1 + monthlyRate, term) - 1)
          );

    for (let i = 1; i <= term; i++) {
      const interestComponent = roundCurrency(remaining * monthlyRate);
      const isLast = i === term;
      const principalComponent = isLast
        ? remaining
        : roundCurrency(Math.min(remaining, fixedInstallment - interestComponent));
      const totalInstallment = isLast
        ? addCurrency(principalComponent, interestComponent)
        : fixedInstallment;
      remaining = Math.max(0, subtractCurrency(remaining, principalComponent));

      schedule.push({
        installmentNumber: i,
        totalInstallment,
        principalComponent,
        interestComponent,
        remainingPrincipal: remaining,
      });
    }
  } else {
    // GERMAN: constant principal amortization + decreasing interest
    const constantPrincipal = roundCurrency(principal / term);
    for (let i = 1; i <= term; i++) {
      const interestComponent = roundCurrency(remaining * monthlyRate);
      const isLast = i === term;
      const principalComponent = isLast
        ? remaining
        : Math.min(remaining, constantPrincipal);
      const totalInstallment = addCurrency(principalComponent, interestComponent);
      remaining = Math.max(0, subtractCurrency(remaining, principalComponent));

      schedule.push({
        installmentNumber: i,
        totalInstallment,
        principalComponent,
        interestComponent,
        remainingPrincipal: remaining,
      });
    }
  }

  const totalInterest = sumCurrency(schedule.map((r) => r.interestComponent));
  const totalPayable = sumCurrency(schedule.map((r) => r.totalInstallment));

  return {
    system: params.system,
    firstInstallment: schedule[0]?.totalInstallment ?? 0,
    lastInstallment: schedule[schedule.length - 1]?.totalInstallment ?? 0,
    totalInterest,
    totalPayable,
    schedule,
  };
}

export function computeNextInstallmentBreakdown(loan: BankLoan): {
  totalAmount: number;
  principalAmount: number;
  interestAmount: number;
} {
  if (loan.status === "PAID_OFF" || loan.remainingPrincipal <= 0) {
    return { totalAmount: 0, principalAmount: 0, interestAmount: 0 };
  }

  const monthlyRate = Math.max(0, loan.annualInterestRate) / 100 / 12;
  const interestAmount = roundCurrency(loan.remainingPrincipal * monthlyRate);
  const remainingTerms = Math.max(1, loan.termMonths - loan.installmentsPaid);

  if (loan.amortizationSystem === "GERMAN") {
    const principalAmount =
      remainingTerms === 1
        ? loan.remainingPrincipal
        : roundCurrency(loan.principalAmount / loan.termMonths);
    const clampedPrincipal = Math.min(loan.remainingPrincipal, principalAmount);
    return {
      totalAmount: addCurrency(clampedPrincipal, interestAmount),
      principalAmount: clampedPrincipal,
      interestAmount,
    };
  }

  // FRENCH: fixed monthly installment
  const totalAmount =
    remainingTerms === 1
      ? addCurrency(loan.remainingPrincipal, interestAmount)
      : Math.min(
          loan.monthlyInstallment,
          addCurrency(loan.remainingPrincipal, interestAmount)
        );
  const principalAmount = Math.max(
    0,
    subtractCurrency(totalAmount, interestAmount)
  );
  return {
    totalAmount: roundCurrency(totalAmount),
    principalAmount: roundCurrency(principalAmount),
    interestAmount,
  };
}

export function computeDtiCapacity(
  monthlyInstallments: number,
  monthlyIncome: number = MONTHLY_INCOME
): DtiCapacityResult {
  const safeIncome = Math.max(1, roundCurrency(monthlyIncome));
  const installments = Math.max(0, roundCurrency(monthlyInstallments));
  const dtiRatio = installments / safeIncome;
  const dtiPercent = roundCurrency(dtiRatio * 100);
  const maxSafeInstallment = roundCurrency(safeIncome * DTI_SAFE_RATIO);
  const remainingSafeCapacity = roundCurrency(
    Math.max(0, maxSafeInstallment - installments)
  );

  let status: DtiHealthStatus = "SAFE";
  let label = "Capacidad saludable (<= 25% DTI)";
  if (dtiRatio > DTI_WARNING_RATIO) {
    status = "DANGER";
    label = "Riesgo alto (> 30% DTI)";
  } else if (dtiRatio > DTI_SAFE_RATIO) {
    status = "WARNING";
    label = "Zona de precaución (25% - 30% DTI)";
  }

  return {
    monthlyIncome: safeIncome,
    monthlyInstallments: installments,
    dtiRatio: Number(dtiRatio.toFixed(4)),
    dtiPercent,
    maxSafeInstallment,
    remainingSafeCapacity,
    status,
    label,
  };
}
