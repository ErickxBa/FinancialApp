import { parseReceiptText } from "@/features/transactions/utils/receiptParser";
import {
  advanceNextDueDate,
  getReminderCountdown,
} from "@/features/budget/utils/reminderMath";

describe("Receipt OCR text parser", () => {
  it("extracts TOTAL A PAGAR and merchant while ignoring subtotal, IVA, and change", () => {
    const ocrText = `
      SUPERMAXI QUITO
      RUC: 1790016919001
      FECHA: 2026-12-07
      LECHE ENTERA 1.50
      PAN INTEGRAL 2.25
      SUBTOTAL 10.00
      IVA 15% 1.50
      TOTAL A PAGAR: $11.50
      EFECTIVO 20.00
      CAMBIO $8.50
    `;

    const parsed = parseReceiptText(ocrText);
    expect(parsed.amount).toBe(11.5);
    expect(parsed.merchant).toBe("SUPERMAXI QUITO");
    expect(parsed.confidence).toBe("HIGH");
  });

  it("handles noisy OCR TOTAL typos and comma decimals", () => {
    const ocrText = `
      FACTURA 001-002-0001234
      JUAN VALDEZ CAFE
      CAPPUCCINO MEDIANO 3,50
      CROISSANT 1,25
      T0TAL USD 4,75
    `;

    const parsed = parseReceiptText(ocrText);
    expect(parsed.amount).toBe(4.75);
    expect(parsed.merchant).toBe("JUAN VALDEZ CAFE");
    expect(parsed.confidence).toBe("HIGH");
  });

  it("parses thousands-separated totals accurately", () => {
    const ocrText = `
      TECNO ECUADOR
      SUB-TOTAL $1,087.74
      IVA $163.16
      TOTAL $1,250.90
    `;

    const parsed = parseReceiptText(ocrText);
    expect(parsed.amount).toBe(1250.9);
    expect(parsed.confidence).toBe("HIGH");
  });

  it("falls back to highest plausible decimal amount when TOTAL keyword is absent", () => {
    const ocrText = `
      PAPELERIA CENTRAL
      CUADERNO 2.40
      ESFERO 0.65
      3.05
    `;

    const parsed = parseReceiptText(ocrText);
    expect(parsed.amount).toBe(3.05);
    expect(parsed.merchant).toBe("PAPELERIA CENTRAL");
    expect(parsed.confidence).toBe("MEDIUM");
  });

  it("returns LOW confidence and null amount when no currency numbers exist", () => {
    const parsed = parseReceiptText("imagen borrosa sin numeros");
    expect(parsed.amount).toBeNull();
    expect(parsed.confidence).toBe("LOW");
  });
});

describe("Recurring reminder due-date advancement and countdown", () => {
  it("advances next_due_date by 1 month cleanly across year boundaries", () => {
    expect(advanceNextDueDate("2026-12-05", 5)).toBe("2027-01-05");
    expect(advanceNextDueDate("2026-06-15", 15)).toBe("2026-07-15");
  });

  it("clamps end-of-month due_day in shorter months and restores it on longer months", () => {
    const febDate = advanceNextDueDate("2026-01-31", 31);
    expect(febDate).toBe("2026-02-28");

    const marDate = advanceNextDueDate(febDate, 31);
    expect(marDate).toBe("2026-03-31");
  });

  it("computes accurate countdown statuses for overdue, today, due soon, and upcoming", () => {
    const ref = new Date(2026, 11, 7); // 2026-12-07
    expect(getReminderCountdown("2026-12-05", ref).status).toBe("OVERDUE");
    expect(getReminderCountdown("2026-12-07", ref).status).toBe("DUE_TODAY");
    expect(getReminderCountdown("2026-12-10", ref).status).toBe("DUE_SOON");
    expect(getReminderCountdown("2026-12-20", ref).status).toBe("UPCOMING");
  });
});
