"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  Building2,
  Calculator,
  CheckCircle2,
  CreditCard,
  Plus,
  ShieldAlert,
  X,
} from "lucide-react";
import {
  computeDtiCapacity,
  computeNextInstallmentBreakdown,
  simulateAmortizationSchedule,
} from "@backend/domain/loan-amortization.engine";
import { createBankLoanSchema } from "@backend/schemas/bank-loan.schema";
import { Button } from "@frontend/components/ui/Button";
import { Card } from "@frontend/components/ui/Card";
import { Input } from "@frontend/components/ui/Input";
import { useBankLoans } from "@frontend/hooks/useBankLoans";
import { usePrivacyMode } from "@frontend/providers/PrivacyProvider";
import { MONTHLY_INCOME } from "@shared/constants/finance.constants";
import {
  AMORTIZATION_SYSTEM_LABELS,
  BANK_LOAN_STATUS_LABELS,
  type AmortizationSystem,
  type BankLoan,
} from "@shared/types";
import { formatCurrency } from "@shared/utils/currency";
import { clamp, subtractCurrency, sumCurrency } from "@shared/utils/math";

interface BankLoansWorkspaceProps {
  userId: string;
  supabaseConfigured: boolean;
}

export function BankLoansWorkspace({
  userId,
  supabaseConfigured,
}: BankLoansWorkspaceProps) {
  const { formatMoney } = usePrivacyMode();
  const {
    bankLoans,
    accounts,
    loading,
    errorMessage,
    activeMonthlyInstallments,
    createBankLoan,
    payInstallment,
  } = useBankLoans(userId, supabaseConfigured);

  const [createOpen, setCreateOpen] = useState(false);
  const [payingLoan, setPayingLoan] = useState<BankLoan | null>(null);
  const [payAccountId, setPayAccountId] = useState("");
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  // Create form state
  const [bankName, setBankName] = useState("");
  const [purpose, setPurpose] = useState("");
  const [principalAmount, setPrincipalAmount] = useState("");
  const [annualInterestRate, setAnnualInterestRate] = useState("11.5");
  const [termMonths, setTermMonths] = useState("12");
  const [amortizationSystem, setAmortizationSystem] =
    useState<AmortizationSystem>("GERMAN");
  const [nextDueDate, setNextDueDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Simulator state
  const [simPrincipal, setSimPrincipal] = useState("1200");
  const [simRate, setSimRate] = useState("12");
  const [simTerm, setSimTerm] = useState("12");
  const [simSystem, setSimSystem] = useState<AmortizationSystem>("GERMAN");

  const totalRemainingDebt = useMemo(
    () =>
      sumCurrency(
        bankLoans
          .filter((l) => l.status === "ACTIVE")
          .map((l) => l.remainingPrincipal)
      ),
    [bankLoans]
  );

  const currentDti = useMemo(
    () => computeDtiCapacity(activeMonthlyInstallments, MONTHLY_INCOME),
    [activeMonthlyInstallments]
  );

  const simResult = useMemo(() => {
    const p = Number(simPrincipal) || 0;
    const r = Number(simRate) || 0;
    const t = Math.max(1, Number(simTerm) || 1);
    return simulateAmortizationSchedule({
      principalAmount: p > 0 ? p : 100,
      annualInterestRate: r,
      termMonths: t,
      system: simSystem,
    });
  }, [simPrincipal, simRate, simSystem, simTerm]);

  const projectedDti = useMemo(
    () =>
      computeDtiCapacity(
        activeMonthlyInstallments + simResult.firstInstallment,
        MONTHLY_INCOME
      ),
    [activeMonthlyInstallments, simResult.firstInstallment]
  );

  async function handleCreateSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const parsed = createBankLoanSchema.safeParse({
      bankName,
      purpose,
      principalAmount,
      annualInterestRate,
      termMonths,
      amortizationSystem,
      nextDueDate,
    });

    if (!parsed.success) {
      setFormError(
        parsed.error.issues[0]?.message ?? "Revisa los datos del crédito."
      );
      return;
    }

    setSubmitting(true);
    try {
      await createBankLoan(parsed.data);
      setCreateOpen(false);
      setBankName("");
      setPurpose("");
      setPrincipalAmount("");
      setFeedbackMessage("Crédito bancario registrado correctamente.");
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "No se pudo registrar el crédito."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePaySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!payingLoan) {
      return;
    }
    const accountId = payAccountId || accounts[0]?.id;
    if (!accountId) {
      return;
    }
    const breakdown = computeNextInstallmentBreakdown(payingLoan);
    setSubmitting(true);
    try {
      await payInstallment({
        loanId: payingLoan.id,
        accountId,
        totalAmount: breakdown.totalAmount,
        principalAmount: breakdown.principalAmount,
        interestAmount: breakdown.interestAmount,
      });
      setPayingLoan(null);
      setFeedbackMessage(
        `Cuota de ${formatMoney(breakdown.totalAmount)} pagada correctamente.`
      );
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "No se pudo pagar la cuota."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-ink md:text-2xl">
            Créditos bancarios por pagar
          </h1>
          <p className="text-sm text-ink-muted">
            Controla tus deudas bancarias (Sistema Francés y Alemán), capacidad DTI sobre $675 y cuotas mensuales.
          </p>
        </div>

        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" />
          Registrar crédito
        </Button>
      </div>

      {!supabaseConfigured ? (
        <Card className="app-card-vault">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-vault" />
            <p className="text-xs text-ink">
              <span className="font-semibold">Modo vista previa local:</span>{" "}
              los créditos y pagos de cuotas se guardan en este navegador.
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
        <div role="alert" className="app-card-alert p-3 text-xs text-danger">
          {errorMessage}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="app-card-alert">
          <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
            Deuda bancaria pendiente
          </p>
          <p className="currency-value mt-1.5 text-2xl font-extrabold text-danger">
            {formatMoney(totalRemainingDebt)}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            Pasivo total descontado de tu Patrimonio Neto
          </p>
        </Card>

        <Card>
          <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
            Cuota mensual comprometida
          </p>
          <p className="currency-value mt-1.5 text-2xl font-bold text-ink">
            {formatMoney(activeMonthlyInstallments)}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            Se descuenta automáticamente de tu liquidez operable ($390)
          </p>
        </Card>

        <Card>
          <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
            Capacidad DTI ({currentDti.dtiPercent}%)
          </p>
          <p
            className={`mt-1.5 text-sm font-bold ${
              currentDti.status === "SAFE"
                ? "text-growth"
                : currentDti.status === "WARNING"
                  ? "text-vault"
                  : "text-danger"
            }`}
          >
            {currentDti.label}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            Margen seguro restante: {formatMoney(currentDti.remainingSafeCapacity)}/mes
          </p>
        </Card>
      </div>

      {/* Active Bank Loans */}
      {loading ? (
        <Card>
          <p className="text-sm text-ink-muted">Cargando créditos bancarios...</p>
        </Card>
      ) : bankLoans.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-10 text-center">
          <Building2 className="mb-3 h-8 w-8 text-brand" />
          <p className="text-sm font-semibold text-ink">
            No tienes créditos bancarios registrados
          </p>
          <p className="mt-1 max-w-sm text-xs text-ink-muted">
            Usa el simulador inferior para evaluar un préstamo antes de solicitarlo, o registra uno existente.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {bankLoans.map((loan) => {
            const paidPrincipal = subtractCurrency(
              loan.principalAmount,
              loan.remainingPrincipal
            );
            const progressPct = clamp(
              loan.principalAmount > 0
                ? (paidPrincipal / loan.principalAmount) * 100
                : 0,
              0,
              100
            );
            const nextBreakdown = computeNextInstallmentBreakdown(loan);

            return (
              <Card key={loan.id} className="flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-ink">
                      {loan.bankName}
                    </h3>
                    <p className="text-xs text-ink-muted">
                      {loan.purpose || "Crédito bancario"} ·{" "}
                      {AMORTIZATION_SYSTEM_LABELS[loan.amortizationSystem]}
                    </p>
                  </div>
                  <span
                    className={
                      loan.status === "PAID_OFF" ? "badge-growth" : "badge-danger"
                    }
                  >
                    {BANK_LOAN_STATUS_LABELS[loan.status]}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 rounded-xl border border-surface-border bg-canvas p-3">
                  <div>
                    <p className="text-[11px] text-ink-muted">Capital pendiente</p>
                    <p className="currency-value text-base font-bold text-danger">
                      {formatMoney(loan.remainingPrincipal)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-ink-muted">Próxima cuota</p>
                    <p className="currency-value text-base font-bold text-ink">
                      {formatMoney(nextBreakdown.totalAmount)}
                    </p>
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="text-ink-muted">
                      Cuotas pagadas: {loan.installmentsPaid}/{loan.termMonths}
                    </span>
                    <span className="currency-value font-semibold text-ink">
                      {progressPct.toFixed(0)}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-canvas">
                    <div
                      className="h-full rounded-full bg-brand transition-all"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-surface-border pt-3">
                  <span className="text-xs text-ink-muted">
                    Vence: {loan.nextDueDate}
                  </span>
                  {loan.status === "ACTIVE" ? (
                    <Button
                      size="sm"
                      onClick={() => {
                        setPayAccountId(accounts[0]?.id ?? "");
                        setPayingLoan(loan);
                      }}
                    >
                      <CreditCard className="h-3.5 w-3.5" />
                      Pagar cuota del mes
                    </Button>
                  ) : (
                    <span className="text-xs font-semibold text-growth">
                      Liquidado
                    </span>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Pre-Loan DTI & Amortization Simulator */}
      <Card>
        <div className="mb-4 flex items-center gap-2">
          <Calculator className="h-5 w-5 text-brand" />
          <div>
            <h2 className="text-sm font-bold text-ink">
              Simulador de crédito y capacidad DTI
            </h2>
            <p className="text-xs text-ink-muted">
              Evalúa cómo un nuevo crédito afecta tu liquidez operable ($390) antes de solicitarlo.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <Input
            id="sim-principal"
            label="Monto ($)"
            type="number"
            value={simPrincipal}
            onChange={(e) => setSimPrincipal(e.target.value)}
            className="currency-value"
          />
          <Input
            id="sim-rate"
            label="Tasa anual (%)"
            type="number"
            step="0.1"
            value={simRate}
            onChange={(e) => setSimRate(e.target.value)}
            className="currency-value"
          />
          <Input
            id="sim-term"
            label="Plazo (meses)"
            type="number"
            value={simTerm}
            onChange={(e) => setSimTerm(e.target.value)}
            className="currency-value"
          />
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="sim-system"
              className="text-xs font-medium uppercase tracking-wide text-ink-muted"
            >
              Sistema
            </label>
            <select
              id="sim-system"
              value={simSystem}
              onChange={(e) =>
                setSimSystem(e.target.value as AmortizationSystem)
              }
              className="input-field"
            >
              <option value="GERMAN">Alemán (Capital fijo)</option>
              <option value="FRENCH">Francés (Cuota fija)</option>
            </select>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-surface-border bg-canvas p-4 sm:grid-cols-3">
          <div>
            <p className="text-[11px] text-ink-muted">Primera cuota estimada</p>
            <p className="currency-value text-lg font-bold text-ink">
              {formatMoney(simResult.firstInstallment)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-ink-muted">Interés total del crédito</p>
            <p className="currency-value text-lg font-bold text-vault">
              {formatMoney(simResult.totalInterest)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-ink-muted">
              DTI proyectado ({projectedDti.dtiPercent}%)
            </p>
            <p
              className={`text-sm font-bold ${
                projectedDti.status === "SAFE"
                  ? "text-growth"
                  : projectedDti.status === "WARNING"
                    ? "text-vault"
                    : "text-danger"
              }`}
            >
              {projectedDti.label}
            </p>
          </div>
        </div>
      </Card>

      {/* Create Bank Loan Modal */}
      {createOpen ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-panel max-w-md">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-ink">
                Registrar crédito bancario
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1.5 text-ink-muted hover:bg-canvas"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError ? (
              <div className="mb-3 rounded-xl border border-danger/40 bg-danger/10 p-3 text-xs text-danger">
                {formError}
              </div>
            ) : null}

            <form onSubmit={handleCreateSubmit} className="flex flex-col gap-3">
              <Input
                id="bl-bank"
                label="Banco / Entidad"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="Ej. Banco Pichincha"
                required
              />
              <Input
                id="bl-purpose"
                label="Propósito"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                placeholder="Ej. Crédito consumo / tarjeta"
              />
              <div className="grid grid-cols-2 gap-3">
                <Input
                  id="bl-amount"
                  label="Monto ($)"
                  type="number"
                  step="0.01"
                  value={principalAmount}
                  onChange={(e) => setPrincipalAmount(e.target.value)}
                  required
                />
                <Input
                  id="bl-rate"
                  label="Tasa anual (%)"
                  type="number"
                  step="0.01"
                  value={annualInterestRate}
                  onChange={(e) => setAnnualInterestRate(e.target.value)}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Input
                  id="bl-term"
                  label="Plazo (meses)"
                  type="number"
                  value={termMonths}
                  onChange={(e) => setTermMonths(e.target.value)}
                  required
                />
                <Input
                  id="bl-due"
                  label="Próximo vencimiento"
                  type="date"
                  value={nextDueDate}
                  onChange={(e) => setNextDueDate(e.target.value)}
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                  Sistema de amortización
                </label>
                <select
                  value={amortizationSystem}
                  onChange={(e) =>
                    setAmortizationSystem(e.target.value as AmortizationSystem)
                  }
                  className="input-field"
                >
                  <option value="GERMAN">Sistema Alemán (Capital fijo)</option>
                  <option value="FRENCH">Sistema Francés (Cuota fija)</option>
                </select>
              </div>
              <div className="mt-2 flex justify-end gap-2">
                <Button
                  variant="secondary"
                  onClick={() => setCreateOpen(false)}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting ? "Guardando..." : "Guardar crédito"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Pay Installment Modal */}
      {payingLoan ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-panel max-w-md">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-ink">
                Pagar cuota del mes — {payingLoan.bankName}
              </h2>
              <button
                type="button"
                onClick={() => setPayingLoan(null)}
                className="rounded-lg p-1.5 text-ink-muted hover:bg-canvas"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {(() => {
              const b = computeNextInstallmentBreakdown(payingLoan);
              return (
                <form onSubmit={handlePaySubmit} className="flex flex-col gap-3.5">
                  <div className="rounded-xl border border-surface-border bg-canvas p-3 text-xs">
                    <div className="flex justify-between">
                      <span className="text-ink-muted">Capital:</span>
                      <span className="currency-value font-semibold">
                        {formatCurrency(b.principalAmount)}
                      </span>
                    </div>
                    <div className="mt-1 flex justify-between">
                      <span className="text-ink-muted">Interés:</span>
                      <span className="currency-value font-semibold">
                        {formatCurrency(b.interestAmount)}
                      </span>
                    </div>
                    <div className="mt-2 flex justify-between border-t border-surface-border pt-2 font-bold">
                      <span>Total a pagar:</span>
                      <span className="currency-value text-danger">
                        {formatCurrency(b.totalAmount)}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                      Cuenta de pago
                    </label>
                    <select
                      value={payAccountId || accounts[0]?.id || ""}
                      onChange={(e) => setPayAccountId(e.target.value)}
                      className="input-field"
                    >
                      {accounts.map((acc) => (
                        <option key={acc.id} value={acc.id}>
                          {acc.name} — {formatCurrency(acc.balance)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="secondary"
                      onClick={() => setPayingLoan(null)}
                    >
                      Cancelar
                    </Button>
                    <Button type="submit" disabled={submitting}>
                      {submitting ? "Procesando..." : "Confirmar pago"}
                    </Button>
                  </div>
                </form>
              );
            })()}
          </div>
        </div>
      ) : null}
    </div>
  );
}
