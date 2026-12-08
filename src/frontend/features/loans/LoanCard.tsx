"use client";

import { ArrowDownLeft, CalendarClock, User } from "lucide-react";
import {
  computeRepaymentProgressPercent,
  getLoanDueStatus,
} from "@backend/domain/loan.engine";
import { Button } from "@frontend/components/ui/Button";
import { Card } from "@frontend/components/ui/Card";
import { usePrivacyMode } from "@frontend/providers/PrivacyProvider";
import {
  LOAN_STATUS_LABELS,
  type LoanStatus,
  type PersonalLoan,
} from "@shared/types";
import { subtractCurrency } from "@shared/utils/math";

interface LoanCardProps {
  loan: PersonalLoan;
  sourceAccountName: string;
  onRepayClick: (loan: PersonalLoan) => void;
}

function getStatusBadgeClass(status: LoanStatus): string {
  switch (status) {
    case "PAID":
      return "badge-growth";
    case "PARTIAL":
      return "badge-brand";
    case "ACTIVE":
    default:
      return "badge-vault";
  }
}

function getDueToneClass(
  tone: "muted" | "vault" | "danger" | "growth"
): string {
  switch (tone) {
    case "danger":
      return "badge-danger";
    case "vault":
      return "badge-vault";
    case "growth":
      return "badge-growth";
    case "muted":
    default:
      return "bg-canvas text-ink-muted";
  }
}

export function LoanCard({
  loan,
  sourceAccountName,
  onRepayClick,
}: LoanCardProps) {
  const { formatMoney } = usePrivacyMode();
  const recovered = subtractCurrency(loan.principalAmount, loan.remainingBalance);
  const progressPct = computeRepaymentProgressPercent(
    loan.principalAmount,
    loan.remainingBalance
  );
  const dueInfo = getLoanDueStatus(loan.dueDate, loan.status);

  return (
    <Card className="flex flex-col justify-between gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-surface-border bg-canvas text-vault">
            <User className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-ink">{loan.borrowerName}</h3>
            <p className="text-xs text-ink-muted">
              Desde: {sourceAccountName} · {loan.loanDate}
            </p>
          </div>
        </div>

        <span
          className={`rounded-lg px-2 py-0.5 text-[11px] font-semibold ${getStatusBadgeClass(
            loan.status
          )}`}
        >
          {LOAN_STATUS_LABELS[loan.status]}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 rounded-xl border border-surface-border bg-canvas p-3">
        <div>
          <p className="text-[11px] text-ink-muted">Monto prestado</p>
          <p className="currency-value text-base font-bold text-ink">
            {formatMoney(loan.principalAmount)}
          </p>
        </div>
        <div>
          <p className="text-[11px] text-ink-muted">Por cobrar</p>
          <p
            className={`currency-value text-base font-bold ${
              loan.remainingBalance > 0 ? "text-vault" : "text-growth"
            }`}
          >
            {formatMoney(loan.remainingBalance)}
          </p>
        </div>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="text-ink-muted">Recuperado</span>
          <span className="currency-value font-semibold text-ink">
            {formatMoney(recovered)} ({progressPct.toFixed(0)}%)
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-canvas">
          <div
            className="h-full rounded-full bg-growth transition-all"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {loan.notes ? (
        <p className="text-xs text-ink-muted">{loan.notes}</p>
      ) : null}

      <div className="flex items-center justify-between gap-2 border-t border-surface-border pt-3">
        <span
          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-medium ${getDueToneClass(
            dueInfo.tone
          )}`}
        >
          <CalendarClock className="h-3.5 w-3.5" />
          {dueInfo.label}
        </span>

        {loan.status !== "PAID" ? (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => onRepayClick(loan)}
          >
            <ArrowDownLeft className="h-3.5 w-3.5 text-growth" />
            Registrar abono
          </Button>
        ) : (
          <span className="text-xs font-semibold text-growth">
            Cobro completado
          </span>
        )}
      </div>
    </Card>
  );
}
