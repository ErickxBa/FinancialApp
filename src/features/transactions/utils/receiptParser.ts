import { roundCurrency } from "@/shared/utils/math";

export interface ParsedReceiptResult {
  amount: number | null;
  merchant: string;
  confidence: "HIGH" | "MEDIUM" | "LOW";
  rawText: string;
}

const TOTAL_LINE_PATTERN =
  /\b(total\s+a\s+pagar|valor\s+total|venta\s+total|total\s+usd|total\s+neto|importe\s+total|monto\s+total|total|t0tal|a\s+pagar)\b/i;

const EXCLUDED_TOTAL_LINE_PATTERN =
  /\b(sub[\s-]*total|iva|impuesto|descuento|cambio|vuelto|ahorro|propina)\b/i;

const NON_MERCHANT_LINE_PATTERN =
  /^(ruc|factura|nota\s+de\s+venta|fecha|hora|tel|telf|telefono|dir|direccion|ticket|comprobante|autorizacion|clave|caja|cajero|cliente|ci|cedula|matriz|sucursal)\b/i;

function normalizeMatchedNumber(token: string): number | null {
  const cleaned = token.replace(/\s+/g, "");
  const lastDot = cleaned.lastIndexOf(".");
  const lastComma = cleaned.lastIndexOf(",");

  let normalized = cleaned;
  if (lastDot !== -1 && lastComma !== -1) {
    if (lastComma > lastDot) {
      // European / EC comma decimal: 1.250,50 -> 1250.50
      normalized = cleaned.replace(/\./g, "").replace(",", ".");
    } else {
      // US dot decimal: 1,250.50 -> 1250.50
      normalized = cleaned.replace(/,/g, "");
    }
  } else if (lastComma !== -1) {
    normalized = cleaned.replace(",", ".");
  }

  const parsed = Number(normalized);
  if (!Number.isFinite(parsed) || parsed <= 0 || parsed >= 100000) {
    return null;
  }

  return roundCurrency(parsed);
}

export function extractCurrencyAmountsFromLine(line: string): number[] {
  const regex =
    /(?:US?\$|USD)?\s*(\d{1,3}(?:[.,]\d{3})*[.,]\d{2}|\d+[.,]\d{2})/gi;
  const results: number[] = [];

  for (const match of line.matchAll(regex)) {
    const rawNumber = match[1];
    if (!rawNumber) {
      continue;
    }
    const value = normalizeMatchedNumber(rawNumber);
    if (value !== null) {
      results.push(value);
    }
  }

  return results;
}

function extractMerchantName(lines: readonly string[]): string {
  const candidates = lines.slice(0, 8);
  for (const rawLine of candidates) {
    const cleaned = rawLine.replace(/[|_*=#]+/g, " ").replace(/\s+/g, " ").trim();
    if (cleaned.length < 3 || cleaned.length > 60) {
      continue;
    }
    if (NON_MERCHANT_LINE_PATTERN.test(cleaned)) {
      continue;
    }
    const letterCount = (cleaned.match(/[a-zA-ZáéíóúñÁÉÍÓÚÑ]/g) ?? []).length;
    if (letterCount < 3) {
      continue;
    }
    return cleaned;
  }
  return "Compra con recibo";
}

export function parseReceiptText(rawText: string): ParsedReceiptResult {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const merchant = extractMerchantName(lines);

  // Priority 1: Explicit TOTAL keyword lines (prefer the last matching total line on the receipt)
  const totalKeywordCandidates: number[] = [];
  for (const line of lines) {
    if (
      TOTAL_LINE_PATTERN.test(line) &&
      !EXCLUDED_TOTAL_LINE_PATTERN.test(line)
    ) {
      const amounts = extractCurrencyAmountsFromLine(line);
      if (amounts.length > 0) {
        totalKeywordCandidates.push(Math.max(...amounts));
      }
    }
  }

  if (totalKeywordCandidates.length > 0) {
    const lastTotal =
      totalKeywordCandidates[totalKeywordCandidates.length - 1] ?? null;
    return {
      amount: lastTotal,
      merchant,
      confidence: "HIGH",
      rawText,
    };
  }

  // Priority 2: Fallback to highest decimal currency amount across non-excluded lines
  const allCandidates: number[] = [];
  for (const line of lines) {
    if (EXCLUDED_TOTAL_LINE_PATTERN.test(line)) {
      continue;
    }
    allCandidates.push(...extractCurrencyAmountsFromLine(line));
  }

  if (allCandidates.length > 0) {
    return {
      amount: Math.max(...allCandidates),
      merchant,
      confidence: "MEDIUM",
      rawText,
    };
  }

  return {
    amount: null,
    merchant,
    confidence: "LOW",
    rawText,
  };
}
