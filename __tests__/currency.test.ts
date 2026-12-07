import {
  addCurrency,
  clamp,
  roundCurrency,
  subtractCurrency,
  sumCurrency,
} from "@/shared/utils/math";
import {
  formatCurrency,
  MASKED_CURRENCY_VALUE,
  parseCurrencyInput,
} from "@/shared/utils/currency";

describe("Currency math helpers", () => {
  it("rounds floating-point edge cases cleanly to 2 decimal places", () => {
    expect(roundCurrency(0.1 + 0.2)).toBe(0.3);
    expect(roundCurrency(1.005)).toBe(1.01);
    expect(roundCurrency(-0.001)).toBe(0);
    expect(roundCurrency(-12.345)).toBe(-12.35);
  });

  it("throws on non-finite numbers", () => {
    expect(() => roundCurrency(Number.NaN)).toThrow();
    expect(() => roundCurrency(Number.POSITIVE_INFINITY)).toThrow();
  });

  it("adds, subtracts, and sums monetary values without float drift", () => {
    expect(addCurrency(390, 0.41)).toBe(390.41);
    expect(subtractCurrency(675, 285)).toBe(390);
    expect(subtractCurrency(100, 0.41)).toBe(99.59);
    expect(sumCurrency([60, 15, 10, 200])).toBe(285);
    expect(sumCurrency([0.1, 0.2, 0.3])).toBe(0.6);
  });

  it("clamps numeric bounds accurately", () => {
    expect(clamp(15, 0, 10)).toBe(10);
    expect(clamp(-5, 0, 10)).toBe(0);
    expect(clamp(5, 0, 10)).toBe(5);
  });
});

describe("Currency formatting and parsing", () => {
  it("formats USD values consistently and supports masking", () => {
    expect(formatCurrency(675)).toBe("$675.00");
    expect(formatCurrency(0.41)).toBe("$0.41");
    expect(formatCurrency(1234.5)).toBe("$1,234.50");
    expect(formatCurrency(675, { masked: true })).toBe(MASKED_CURRENCY_VALUE);
  });

  it("parses user-entered currency strings safely", () => {
    expect(parseCurrencyInput("12.50")).toBe(12.5);
    expect(parseCurrencyInput("$1,250.75")).toBe(1250.75);
    expect(parseCurrencyInput("13,45")).toBe(13.45);
    expect(parseCurrencyInput("")).toBeNull();
    expect(parseCurrencyInput("abc")).toBeNull();
  });
});
