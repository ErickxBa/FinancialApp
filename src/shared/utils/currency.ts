import { roundCurrency } from "@shared/utils/math";

export interface FormatCurrencyOptions {
  currency?: string;
  locale?: string;
  masked?: boolean;
}

export const MASKED_CURRENCY_VALUE = "$••••";

export function formatCurrency(
  amount: number,
  options: FormatCurrencyOptions = {}
): string {
  const { currency = "USD", locale = "en-US", masked = false } = options;

  if (masked) {
    return MASKED_CURRENCY_VALUE;
  }

  const normalized = roundCurrency(amount);
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(normalized);
}

export function parseCurrencyInput(raw: string): number | null {
  const sanitized = raw.trim().replace(/[^0-9.,-]/g, "");
  if (!sanitized) {
    return null;
  }

  const normalized =
    sanitized.includes(",") && !sanitized.includes(".")
      ? sanitized.replace(",", ".")
      : sanitized.replace(/,/g, "");

  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) {
    return null;
  }

  return roundCurrency(parsed);
}
