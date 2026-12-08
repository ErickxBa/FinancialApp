"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  HandCoins,
  Plus,
  ShieldAlert,
} from "lucide-react";
import { summarizeLoans } from "@backend/domain/loan.engine";
import { Button } from "@frontend/components/ui/Button";
import { Card } from "@frontend/components/ui/Card";
import { useLoans } from "@frontend/hooks/useLoans";
import { usePrivacyMode } from "@frontend/providers/PrivacyProvider";
import { CreateLoanModal } from "@frontend/features/loans/CreateLoanModal";
import { LoanCard } from "@frontend/features/loans/LoanCard";
import { RepayLoanModal } from "@frontend/features/loans/RepayLoanModal";
import type {
  CreateLoanFormInput,
  PersonalLoan,
  RepayLoanFormInput,
} from "@shared/types";

interface LoansWorkspaceProps {
  userId: string;
  supabaseConfigured: boolean;
}

type LoanFilter = "RECEIVABLE" | "PAID" | "ALL";

export function LoansWorkspace({
  userId,
  supabaseConfigured,
}: LoansWorkspaceProps) {
  const { formatMoney } = usePrivacyMode();
  const {
    loans,
    accounts,
    loading,
    errorMessage,
    createLoan,
    recordRepayment,
  } = useLoans(userId, supabaseConfigured);

  const [createOpen, setCreateOpen] = useState(false);
  const [repayingLoan, setRepayingLoan] = useState<PersonalLoan | null>(null);
  const [filter, setFilter] = useState<LoanFilter>("RECEIVABLE");
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const summary = useMemo(() => summarizeLoans(loans), [loans]);

  const accountNames = useMemo(
    () => new Map(accounts.map((acc) => [acc.id, acc.name])),
    [accounts]
  );

  const filteredLoans = useMemo(() => {
    if (filter === "RECEIVABLE") {
      return loans.filter((l) => l.status !== "PAID");
    }
    if (filter === "PAID") {
      return loans.filter((l) => l.status === "PAID");
    }
    return loans;
  }, [filter, loans]);

  async function handleCreateLoan(input: CreateLoanFormInput) {
    await createLoan(input);
    setFeedbackMessage(
      `Préstamo de ${formatMoney(input.principalAmount)} a ${input.borrowerName} registrado en Dinero Prestado por Cobrar.`
    );
  }

  async function handleRecordRepayment(input: RepayLoanFormInput) {
    await recordRepayment(input);
    setFeedbackMessage(
      `Abono de ${formatMoney(input.repaymentAmount)} acreditado correctamente.`
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-ink md:text-2xl">
            Préstamos personales y abonos
          </h1>
          <p className="text-sm text-ink-muted">
            Controla el dinero prestado desde tus ahorros como activo por cobrar y registra abonos parciales o totales.
          </p>
        </div>

        <Button
          disabled={accounts.length === 0}
          onClick={() => setCreateOpen(true)}
        >
          <Plus className="h-4 w-4" />
          Nuevo préstamo
        </Button>
      </div>

      {!supabaseConfigured ? (
        <Card className="app-card-vault">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-vault" />
            <p className="text-xs text-ink">
              <span className="font-semibold">Modo vista previa local:</span>{" "}
              los préstamos y abonos actualizan tus cuentas locales hasta conectar Supabase.
            </p>
          </div>
        </Card>
      ) : null}

      {feedbackMessage ? (
        <div className="flex items-center justify-between rounded-xl border border-growth/40 bg-growth/10 px-4 py-3 text-xs font-medium text-growth">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {feedbackMessage}
          </span>
          <button
            type="button"
            onClick={() => setFeedbackMessage(null)}
            className="text-xs underline"
          >
            Ocultar
          </button>
        </div>
      ) : null}

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-xs font-medium text-danger"
        >
          {errorMessage}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="app-card-vault">
          <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
            Dinero Prestado por Cobrar
          </p>
          <p className="currency-value mt-1.5 text-2xl font-extrabold text-vault">
            {formatMoney(summary.totalReceivableBalance)}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            Activo por cobrar ({summary.activeOrPartialCount} pendientes) — separado de tu efectivo líquido
          </p>
        </Card>

        <Card>
          <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
            Capital recuperado
          </p>
          <p className="currency-value mt-1.5 text-2xl font-bold text-growth">
            {formatMoney(summary.totalRecoveredAmount)}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            {summary.paidCount} préstamos saldados totalmente
          </p>
        </Card>

        <Card>
          <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
            Total prestado histórico
          </p>
          <p className="currency-value mt-1.5 text-2xl font-bold text-ink">
            {formatMoney(summary.totalPrincipalLent)}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            {loans.length} préstamos registrados
          </p>
        </Card>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { key: "RECEIVABLE", label: "Por cobrar" },
            { key: "PAID", label: "Pagados" },
            { key: "ALL", label: "Todos" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              filter === tab.key
                ? "bg-brand text-white dark:text-slate-950"
                : "border border-surface-border bg-surface text-ink-muted hover:text-ink"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <Card>
          <p className="text-sm text-ink-muted">Cargando préstamos...</p>
        </Card>
      ) : filteredLoans.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-10 text-center">
          <HandCoins className="mb-3 h-8 w-8 text-vault" />
          <p className="text-sm font-semibold text-ink">
            No hay préstamos en esta vista
          </p>
          <p className="mt-1 max-w-sm text-xs text-ink-muted">
            Cuando prestes dinero desde tu fondo de ahorro, regístralo aquí para llevar control de abonos parciales y fechas de cobro.
          </p>
          {filter === "RECEIVABLE" ? (
            <Button
              className="mt-4"
              disabled={accounts.length === 0}
              onClick={() => setCreateOpen(true)}
            >
              <Plus className="h-4 w-4" />
              Registrar préstamo
            </Button>
          ) : null}
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredLoans.map((loan) => (
            <LoanCard
              key={loan.id}
              loan={loan}
              sourceAccountName={
                accountNames.get(loan.sourceAccountId) ?? "Cuenta origen"
              }
              onRepayClick={(selected) => setRepayingLoan(selected)}
            />
          ))}
        </div>
      )}

      {createOpen ? (
        <CreateLoanModal
          accounts={accounts}
          onClose={() => setCreateOpen(false)}
          onCreate={handleCreateLoan}
        />
      ) : null}

      {repayingLoan ? (
        <RepayLoanModal
          loan={repayingLoan}
          accounts={accounts}
          onClose={() => setRepayingLoan(null)}
          onRepay={handleRecordRepayment}
        />
      ) : null}
    </div>
  );
}
