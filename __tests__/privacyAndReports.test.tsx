import { act, fireEvent, render, screen } from "@testing-library/react";
import {
  PRIVACY_AUTO_LOCK_MS,
  PrivacyProvider,
  usePrivacyMode,
} from "@/shared/hooks/usePrivacyMode";
import {
  formatCurrency,
  MASKED_CURRENCY_VALUE,
} from "@/shared/utils/currency";
import {
  aggregateMonthlyReport,
  buildExcelSheetsData,
  filterTransactionsByMonth,
  formatMonthLabel,
} from "@/features/reports/utils/reportAggregator";
import type { MonthlyReportDataset } from "@/features/reports/types";

function PrivacyProbe() {
  const { isPrivacyMasked, lastAutoLockReason, togglePrivacy, formatMoney } =
    usePrivacyMode();

  return (
    <div>
      <span data-testid="masked-state">{String(isPrivacyMasked)}</span>
      <span data-testid="lock-reason">{lastAutoLockReason ?? "none"}</span>
      <span data-testid="money-value">{formatMoney(675)}</span>
      <button type="button" onClick={togglePrivacy}>
        Toggle
      </button>
    </div>
  );
}

describe("Smart Privacy Mode (Ojito) and 45s Auto-Lock", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
    Object.defineProperty(document, "visibilityState", {
      value: "visible",
      configurable: true,
    });
  });

  it("formats masked currency consistently as $••••", () => {
    expect(formatCurrency(675, { masked: true })).toBe(MASKED_CURRENCY_VALUE);
    expect(formatCurrency(675, { masked: false })).toBe("$675.00");
  });

  it("resets countdown on user activity and auto-locks after 45 seconds of inactivity", () => {
    render(
      <PrivacyProvider>
        <PrivacyProbe />
      </PrivacyProvider>
    );

    expect(screen.getByTestId("masked-state").textContent).toBe("false");
    expect(screen.getByTestId("money-value").textContent).toBe("$675.00");

    // Advance 30s, then trigger user activity -> timer resets to another 45s
    act(() => {
      jest.advanceTimersByTime(30_000);
      fireEvent.mouseMove(window);
    });

    // At +20s after activity (50s total), still unmasked
    act(() => {
      jest.advanceTimersByTime(20_000);
    });
    expect(screen.getByTestId("masked-state").textContent).toBe("false");

    // Advance remaining 25s (45s since last activity) -> auto-locks
    act(() => {
      jest.advanceTimersByTime(PRIVACY_AUTO_LOCK_MS - 20_000);
    });

    expect(screen.getByTestId("masked-state").textContent).toBe("true");
    expect(screen.getByTestId("lock-reason").textContent).toBe("inactivity");
    expect(screen.getByTestId("money-value").textContent).toBe(
      MASKED_CURRENCY_VALUE
    );
  });

  it("immediately enables privacy masking when tab/app visibility becomes hidden", () => {
    render(
      <PrivacyProvider>
        <PrivacyProbe />
      </PrivacyProvider>
    );

    expect(screen.getByTestId("masked-state").textContent).toBe("false");

    act(() => {
      Object.defineProperty(document, "visibilityState", {
        value: "hidden",
        configurable: true,
      });
      document.dispatchEvent(new Event("visibilitychange"));
    });

    expect(screen.getByTestId("masked-state").textContent).toBe("true");
    expect(screen.getByTestId("lock-reason").textContent).toBe("visibility");
    expect(screen.getByTestId("money-value").textContent).toBe(
      MASKED_CURRENCY_VALUE
    );
  });
});

describe("Monthly report aggregation and Excel sheet builders", () => {
  const sampleDataset: MonthlyReportDataset = {
    monthKey: "2026-12",
    monthLabel: "Diciembre 2026",
    summary: {
      monthlyIncome: 675,
      committedOutflows: 85,
      investmentAllocation: 200,
      operableBudgetBase: 390,
      operableSpent: 15.45,
      remainingOperableBalance: 374.55,
    },
    burnRate: {
      totalDaysInMonth: 31,
      currentDayOfMonth: 7,
      remainingDaysInMonth: 25,
      operableBudgetBase: 390,
      operableSpent: 15.45,
      remainingOperableBalance: 374.55,
      baselineDailyLimit: 12.58,
      dailySafeLimit: 14.98,
      monthElapsedPercent: 22.58,
      budgetSpentPercent: 3.96,
      paceRatio: 0.18,
      healthStatus: "UNDER_PACE",
      healthLabel: "Ritmo saludable (con colchón)",
    },
    accounts: [
      {
        id: "acc-1",
        userId: "u1",
        name: "Cuenta Pichincha",
        accountType: "CHECKING",
        institution: "Banco Pichincha",
        balance: 374.55,
        interbankFee: 0.41,
        isArchived: false,
        createdAt: "2026-12-01T00:00:00.000Z",
        updatedAt: "2026-12-01T00:00:00.000Z",
      },
      {
        id: "acc-2",
        userId: "u1",
        name: "Fondo Familiar",
        accountType: "FROZEN_SAVINGS",
        institution: "Banco Bolivariano",
        balance: 10,
        interbankFee: 0.41,
        isArchived: false,
        createdAt: "2026-12-01T00:00:00.000Z",
        updatedAt: "2026-12-01T00:00:00.000Z",
      },
    ],
    categories: [
      {
        id: "cat-1",
        userId: "u1",
        name: "Alimentación y Esenciales",
        bucketType: "ESSENTIAL",
        monthlyBudget: 265,
        icon: "utensils",
        color: "#0F766E",
        isSystem: false,
      },
    ],
    transactions: [
      {
        id: "tx-1",
        userId: "u1",
        accountId: "acc-1",
        categoryId: "cat-1",
        transactionType: "EXPENSE",
        amount: 15.45,
        feeAmount: 0,
        description: "Almuerzo y Metro",
        notes: null,
        occurredAt: "2026-12-07T12:00:00.000Z",
      },
      {
        id: "tx-2",
        userId: "u1",
        accountId: "acc-1",
        categoryId: null,
        transactionType: "TRANSFER",
        amount: 50,
        feeAmount: 0.41,
        description: "Transferencia interbancaria",
        notes: null,
        occurredAt: "2026-12-05T10:00:00.000Z",
      },
    ],
    investments: [
      {
        id: "inv-1",
        userId: "u1",
        accountId: null,
        name: "Póliza 360",
        instrumentType: "FIXED_TERM",
        principalInvested: 200,
        annualYieldRate: 8.0,
        startDate: "2026-12-01",
        maturityDate: "2027-12-01",
        projectedReturn: 16.6,
        status: "ACTIVE",
        notes: null,
        createdAt: "2026-12-01T00:00:00.000Z",
        updatedAt: "2026-12-01T00:00:00.000Z",
      },
    ],
    loans: [
      {
        id: "loan-1",
        userId: "u1",
        sourceAccountId: "acc-1",
        borrowerName: "Carlos",
        principalAmount: 60,
        remainingBalance: 40,
        loanDate: "2026-12-02",
        dueDate: "2026-12-30",
        status: "PARTIAL",
        notes: null,
        createdAt: "2026-12-02T00:00:00.000Z",
        updatedAt: "2026-12-03T00:00:00.000Z",
      },
    ],
  };

  it("formats Spanish month labels and filters transactions by YYYY-MM", () => {
    expect(formatMonthLabel("2026-12")).toBe("Diciembre 2026");

    const filtered = filterTransactionsByMonth(
      [
        ...sampleDataset.transactions,
        {
          ...sampleDataset.transactions[0]!,
          id: "tx-prev-month",
          occurredAt: "2026-11-28T10:00:00.000Z",
        },
      ],
      "2026-12"
    );
    expect(filtered).toHaveLength(2);
  });

  it("aggregates monthly report metrics and maps all 4 Excel sheets accurately", () => {
    const stats = aggregateMonthlyReport(sampleDataset);
    expect(stats).toEqual({
      totalExpenses: 15.45,
      totalTransfers: 50,
      totalTransferFees: 0.41,
      totalAdjustmentsNet: 0,
      operableLiquidity: 374.55,
      frozenSavings: 10,
      investedWealth: 200,
      receivableLoans: 40,
      transactionCount: 2,
    });

    const sheets = buildExcelSheetsData(sampleDataset);
    expect(sheets.Movimientos).toHaveLength(2);
    expect(sheets.Movimientos[0]?.Categoría).toBe("Alimentación y Esenciales");
    expect(sheets.Movimientos[1]?.["Comisión (USD)"]).toBe(0.41);
    expect(sheets.Cuentas).toHaveLength(2);
    expect(sheets.Inversiones).toHaveLength(1);
    expect(sheets.Préstamos).toHaveLength(1);
    expect(sheets.Préstamos[0]?.["Saldo por Cobrar (USD)"]).toBe(40);
  });
});
