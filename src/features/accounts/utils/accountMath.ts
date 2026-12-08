import {
  DEFAULT_INTERBANK_FEE,
  type Account,
  type ReconciliationCalculation,
  type TransferBreakdown,
} from "@/features/accounts/types";
import {
  addCurrency,
  roundCurrency,
  subtractCurrency,
  sumCurrency,
} from "@/shared/utils/math";

type FeeComparableAccount = Pick<
  Account,
  "accountType" | "institution" | "interbankFee"
>;

export function normalizeInstitutionName(institution: string): string {
  return institution.trim().toLowerCase();
}

export function calculateInterbankFee(
  source: FeeComparableAccount,
  target: Pick<Account, "accountType" | "institution">
): number {
  const bothChecking =
    source.accountType === "CHECKING" && target.accountType === "CHECKING";

  if (!bothChecking) {
    return 0;
  }

  const differentInstitution =
    normalizeInstitutionName(source.institution) !==
    normalizeInstitutionName(target.institution);

  if (!differentInstitution) {
    return 0;
  }

  const configuredFee = Number.isFinite(source.interbankFee)
    ? source.interbankFee
    : DEFAULT_INTERBANK_FEE;

  return roundCurrency(Math.max(0, configuredFee));
}

export function calculateTransferBreakdown(
  source: FeeComparableAccount,
  target: Pick<Account, "accountType" | "institution">,
  amount: number
): TransferBreakdown {
  const normalizedAmount = roundCurrency(Math.max(0, amount));
  const feeAmount = calculateInterbankFee(source, target);
  const totalDebited = addCurrency(normalizedAmount, feeAmount);

  return {
    amount: normalizedAmount,
    feeAmount,
    totalDebited,
    isInterbankFeeApplied: feeAmount > 0,
  };
}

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

export function summarizeAccountBalances(accounts: readonly Account[]) {
  const operableTypes = new Set(["CHECKING", "CASH", "DIGITAL_WALLET"]);

  const operableLiquidity = sumCurrency(
    accounts
      .filter((acc) => !acc.isArchived && operableTypes.has(acc.accountType))
      .map((acc) => acc.balance)
  );

  const frozenTotal = sumCurrency(
    accounts
      .filter((acc) => !acc.isArchived && acc.accountType === "FROZEN_SAVINGS")
      .map((acc) => acc.balance)
  );

  const investmentTotal = sumCurrency(
    accounts
      .filter((acc) => !acc.isArchived && acc.accountType === "INVESTMENT_VAULT")
      .map((acc) => acc.balance)
  );

  return {
    operableLiquidity,
    frozenTotal,
    investmentTotal,
    netWorthTotal: addCurrency(
      operableLiquidity,
      addCurrency(frozenTotal, investmentTotal)
    ),
  };
}
