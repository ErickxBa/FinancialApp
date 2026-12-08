import type { ReconciliationCalculation } from "@shared/types";
import { roundCurrency, subtractCurrency } from "@shared/utils/math";

export function calculateReconciliationDelta(
  currentBalance: number,
  realBalance: number
): ReconciliationCalculation {
  const previousBalance = roundCurrency(currentBalance);
  const normalizedReal = roundCurrency(realBalance);
  const delta = subtractCurrency(normalizedReal, previousBalance);

  return {
    previousBalance,
    realBalance: normalizedReal,
    delta,
    hasDifference: delta !== 0,
  };
}
