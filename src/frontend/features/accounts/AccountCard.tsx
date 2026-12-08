"use client";

import {
  Banknote,
  Building2,
  Lock,
  Pencil,
  Scale,
  Smartphone,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { Button } from "@frontend/components/ui/Button";
import { Card } from "@frontend/components/ui/Card";
import { usePrivacyMode } from "@frontend/providers/PrivacyProvider";
import { ACCOUNT_TYPE_LABELS, type Account, type AccountType } from "@shared/types";

interface AccountCardProps {
  account: Account;
  onEdit: (account: Account) => void;
  onDelete: (account: Account) => void;
  onReconcile: (account: Account) => void;
  onTransferFrom: (account: Account) => void;
}

function getAccountBadgeStyle(accountType: AccountType): {
  badgeClass: string;
  balanceClass: string;
} {
  switch (accountType) {
    case "FROZEN_SAVINGS":
      return {
        badgeClass: "badge-vault",
        balanceClass: "text-vault",
      };
    case "INVESTMENT_VAULT":
      return {
        badgeClass: "badge-growth",
        balanceClass: "text-growth",
      };
    case "DIGITAL_WALLET":
    case "CASH":
    case "CHECKING":
    default:
      return {
        badgeClass: "badge-brand",
        balanceClass: "text-ink",
      };
  }
}

function AccountTypeIcon({ accountType }: { accountType: AccountType }) {
  switch (accountType) {
    case "CASH":
      return <Banknote className="h-4 w-4 text-brand" />;
    case "DIGITAL_WALLET":
      return <Smartphone className="h-4 w-4 text-brand" />;
    case "FROZEN_SAVINGS":
      return <Lock className="h-4 w-4 text-vault" />;
    case "INVESTMENT_VAULT":
      return <TrendingUp className="h-4 w-4 text-growth" />;
    case "CHECKING":
    default:
      return <Building2 className="h-4 w-4 text-brand" />;
  }
}

export function AccountCard({
  account,
  onEdit,
  onDelete,
  onReconcile,
  onTransferFrom,
}: AccountCardProps) {
  const { formatMoney } = usePrivacyMode();
  const { badgeClass, balanceClass } = getAccountBadgeStyle(account.accountType);

  return (
    <Card className="flex flex-col justify-between gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-surface-border bg-canvas">
            <AccountTypeIcon accountType={account.accountType} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-ink">{account.name}</h3>
            <p className="text-xs text-ink-muted">{account.institution}</p>
          </div>
        </div>

        <span className={badgeClass}>
          {ACCOUNT_TYPE_LABELS[account.accountType]}
        </span>
      </div>

      <div>
        <p className="text-[11px] font-medium uppercase tracking-wide text-ink-muted">
          Saldo actual
        </p>
        <p className={`currency-value mt-0.5 text-2xl ${balanceClass}`}>
          {formatMoney(account.balance)}
        </p>
        {account.accountType === "CHECKING" ? (
          <p className="tabular-nums mt-1 text-xs text-ink-muted">
            Comisión interbancaria: {formatMoney(account.interbankFee)}
          </p>
        ) : (
          <p className="mt-1 text-xs text-growth">
            Sin comisión interbancaria ({formatMoney(0)})
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-surface-border pt-3">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onReconcile(account)}
          className="flex-1"
        >
          <Scale className="h-3.5 w-3.5 text-brand" />
          Cuadrar saldo real
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => onTransferFrom(account)}
          title="Transferir desde esta cuenta"
        >
          Transferir
        </Button>

        <button
          type="button"
          onClick={() => onEdit(account)}
          aria-label={`Editar ${account.name}`}
          title="Editar cuenta"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-surface-border bg-canvas text-ink-muted hover:text-ink"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => onDelete(account)}
          aria-label={`Eliminar ${account.name}`}
          title="Eliminar o archivar cuenta"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-surface-border bg-canvas text-danger/80 hover:bg-danger/10 hover:text-danger"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </Card>
  );
}
