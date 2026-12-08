import {
  computeDtiCapacity,
  computeNextInstallmentBreakdown,
  simulateAmortizationSchedule,
} from "@backend/domain/loan-amortization.engine";
import type { BankLoan } from "@shared/types";

describe("Bank loan amortization engine (French & German)", () => {
  it("calculates French fixed-installment amortization accurately", () => {
    const sim = simulateAmortizationSchedule({
      principalAmount: 1200,
      annualInterestRate: 12,
      termMonths: 12,
      system: "FRENCH",
    });

    expect(sim.schedule).toHaveLength(12);
    expect(sim.firstInstallment).toBe(106.62);
    expect(sim.schedule[11]?.remainingPrincipal).toBe(0);
    expect(sim.totalInterest).toBeGreaterThan(75);
    expect(sim.totalInterest).toBeLessThan(85);
  });

  it("calculates German constant-principal amortization with decreasing installments", () => {
    const sim = simulateAmortizationSchedule({
      principalAmount: 1200,
      annualInterestRate: 12,
      termMonths: 12,
      system: "GERMAN",
    });

    expect(sim.schedule).toHaveLength(12);
    expect(sim.schedule[0]?.principalComponent).toBe(100);
    expect(sim.schedule[0]?.interestComponent).toBe(12);
    expect(sim.firstInstallment).toBe(112);
    expect(sim.lastInstallment).toBe(101);
    expect(sim.schedule[11]?.remainingPrincipal).toBe(0);
  });

  it("computes next installment principal/interest split for an active German loan", () => {
    const loan: BankLoan = {
      id: "bl-1",
      userId: "u1",
      bankName: "Banco Pichincha",
      purpose: "Consumo",
      principalAmount: 1200,
      annualInterestRate: 12,
      termMonths: 12,
      amortizationSystem: "GERMAN",
      monthlyInstallment: 112,
      remainingPrincipal: 1000,
      installmentsPaid: 2,
      nextDueDate: "2027-01-05",
      status: "ACTIVE",
      createdAt: "2026-12-01T00:00:00.000Z",
    };

    const breakdown = computeNextInstallmentBreakdown(loan);
    expect(breakdown).toEqual({
      principalAmount: 100,
      interestAmount: 10,
      totalAmount: 110,
    });
  });
});

describe("DTI borrowing capacity against $675 monthly income", () => {
  it("flags <= 25% ($168.75) as SAFE, 25%-30% as WARNING, and > 30% as DANGER", () => {
    const safe = computeDtiCapacity(112, 675);
    expect(safe.status).toBe("SAFE");
    expect(safe.maxSafeInstallment).toBe(168.75);
    expect(safe.remainingSafeCapacity).toBe(56.75);

    const warning = computeDtiCapacity(180, 675);
    expect(warning.status).toBe("WARNING");

    const danger = computeDtiCapacity(220, 675);
    expect(danger.status).toBe("DANGER");
  });
});
