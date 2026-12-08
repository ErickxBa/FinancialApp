"use client";

import { useMemo, useState } from "react";
import {
  ArrowRightLeft,
  CheckCircle2,
  Plus,
  ShieldAlert,
  Wallet,
} from "lucide-react";
import { Button } from "@/shared/components/ui/Button";
import { Card } from "@/shared/components/ui/Card";
import { usePrivacyMode } from "@/shared/hooks/usePrivacyMode";
import { useAccounts } from "@/features/accounts/hooks/useAccounts";
import { summarizeAccountBalances } from "@/features/accounts/utils/accountMath";
import { AccountCard } from "@/features/accounts/components/AccountCard";
import { AccountFormModal } from "@/features/accounts/components/AccountFormModal";
import { TransferModal } from "@/features/accounts/components/TransferModal";
import { ReconcileModal } from "@/features/accounts/components/ReconcileModal";
import type {
  Account,
  AccountFormInput,
  ReconcileFormInput,
  TransferFormInput,
} from "@/features/accounts/types";

interface AccountsWorkspaceProps {
  userId: string;
  supabaseConfigured: boolean;
}

export function AccountsWorkspace({
  userId,
  supabaseConfigured,
}: AccountsWorkspaceProps) {
  const { formatMoney } = usePrivacyMode();
  const {
    accounts,
    recentActivity,
    loading,
    errorMessage,
    createAccount,
    updateAccount,
    removeAccount,
    executeTransfer,
    reconcileAccount,
  } = useAccounts(userId, supabaseConfigured);

  const [formOpen, setFormOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [transferSourceId, setTransferSourceId] = useState<string | undefined>(
    undefined
  );
  const [transferOpen, setTransferOpen] = useState(false);
  const [reconcilingAccount, setReconcilingAccount] = useState<Account | null>(
    null
  );
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const summary = useMemo(
    () => summarizeAccountBalances(accounts),
    [accounts]
  );

  const accountNamesById = useMemo(() => {
    const map = new Map<string, string>();
    accounts.forEach((acc) => map.set(acc.id, acc.name));
    return map;
  }, [accounts]);

  async function handleSaveAccount(input: AccountFormInput) {
    if (editingAccount) {
      await updateAccount(editingAccount.id, input);
      setFeedbackMessage("Cuenta actualizada correctamente.");
    } else {
      await createAccount(input);
      setFeedbackMessage("Nueva cuenta creada correctamente.");
    }
  }

  async function handleDeleteAccount(account: Account) {
    const confirmed = window.confirm(
      `¿Deseas eliminar la cuenta "${account.name}"? Si ya tiene movimientos, se archivará para conservar tu historial.`
    );
    if (!confirmed) {
      return;
    }
    const result = await removeAccount(account.id);
    setFeedbackMessage(
      result === "archived"
        ? "La cuenta tenía historial y fue archivada."
        : "Cuenta eliminada correctamente."
    );
  }

  async function handleConfirmTransfer(input: TransferFormInput) {
    const result = await executeTransfer(input);
    setFeedbackMessage(
      result.feeAmount > 0
        ? `Transferencia de ${formatMoney(result.amount)} completada (comisión interbancaria: ${formatMoney(result.feeAmount)}).`
        : `Transferencia de ${formatMoney(result.amount)} completada sin comisión (${formatMoney(0)}).`
    );
  }

  async function handleConfirmReconcile(input: ReconcileFormInput) {
    const result = await reconcileAccount(input);
    if (!result.reconciled) {
      setFeedbackMessage("El saldo real coincide exactamente con la app.");
      return;
    }
    const sign = result.delta > 0 ? "+" : "";
    setFeedbackMessage(
      `Saldo cuadrado con ajuste de ${sign}${formatMoney(result.delta)} en "Ajuste de conciliación".`
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-ink md:text-2xl">
            Cuentas y transferencias
          </h1>
          <p className="text-sm text-ink-muted">
            Mapeo multi-cuenta, cálculo automático de comisión interbancaria ($0.41) y cuadre de saldo real.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            disabled={accounts.length < 2}
            onClick={() => {
              setTransferSourceId(accounts[0]?.id);
              setTransferOpen(true);
            }}
          >
            <ArrowRightLeft className="h-4 w-4 text-brand" />
            Transferir
          </Button>
          <Button
            onClick={() => {
              setEditingAccount(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Nueva cuenta
          </Button>
        </div>
      </div>

      {!supabaseConfigured ? (
        <Card className="border-vault/40 bg-vault/10">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-vault" />
            <p className="text-xs text-ink">
              <span className="font-semibold">Modo vista previa local:</span>{" "}
              los cambios se guardan en este navegador hasta que configures Supabase en{" "}
              <code className="font-mono font-semibold">.env.local</code>.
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
            Liquidez operable
          </p>
          <p className="tabular-nums mt-1.5 text-2xl font-bold text-brand">
            {formatMoney(summary.operableLiquidity)}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            Bancos, Deuna! y efectivo
          </p>
        </Card>

        <Card>
          <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
            Bóveda de inversión
          </p>
          <p className="tabular-nums mt-1.5 text-2xl font-bold text-growth">
            {formatMoney(summary.investmentTotal)}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            Capital separado de gasto
          </p>
        </Card>

        <Card>
          <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
            Ahorro congelado
          </p>
          <p className="tabular-nums mt-1.5 text-2xl font-bold text-vault">
            {formatMoney(summary.frozenTotal)}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            Fondo familiar no operable
          </p>
        </Card>

        <Card>
          <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
            Patrimonio en cuentas
          </p>
          <p className="tabular-nums mt-1.5 text-2xl font-bold text-ink">
            {formatMoney(summary.netWorthTotal)}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            {accounts.length} cuentas activas
          </p>
        </Card>
      </div>

      {loading ? (
        <Card>
          <p className="text-sm text-ink-muted">Cargando cuentas...</p>
        </Card>
      ) : accounts.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-10 text-center">
          <Wallet className="mb-3 h-8 w-8 text-brand" />
          <p className="text-sm font-semibold text-ink">
            Aún no has registrado cuentas
          </p>
          <p className="mt-1 max-w-sm text-xs text-ink-muted">
            Crea tus cuentas de Banco Pichincha, Banco Bolivariano, Deuna! y Efectivo para controlar tus saldos reales.
          </p>
          <Button
            className="mt-4"
            onClick={() => {
              setEditingAccount(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Crear primera cuenta
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {accounts.map((account) => (
            <AccountCard
              key={account.id}
              account={account}
              onEdit={(acc) => {
                setEditingAccount(acc);
                setFormOpen(true);
              }}
              onDelete={(acc) => void handleDeleteAccount(acc)}
              onReconcile={(acc) => setReconcilingAccount(acc)}
              onTransferFrom={(acc) => {
                setTransferSourceId(acc.id);
                setTransferOpen(true);
              }}
            />
          ))}
        </div>
      )}

      {recentActivity.length > 0 ? (
        <Card>
          <h2 className="mb-3 text-sm font-bold text-ink">
            Últimas transferencias y conciliaciones
          </h2>
          <div className="divide-y divide-surface-border">
            {recentActivity.map((item) => {
              const sourceName =
                accountNamesById.get(item.accountId) ?? "Cuenta";
              const targetName = item.targetAccountId
                ? accountNamesById.get(item.targetAccountId) ?? "Destino"
                : null;
              const isAdjustment = item.transactionType === "ADJUSTMENT";

              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-1 py-2.5 text-xs sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="font-semibold text-ink">
                      {item.description}
                      {targetName ? ` (${sourceName} → ${targetName})` : ` (${sourceName})`}
                    </p>
                    {item.notes ? (
                      <p className="text-ink-muted">{item.notes}</p>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-3">
                    {item.feeAmount > 0 ? (
                      <span className="tabular-nums rounded-md bg-danger/10 px-2 py-0.5 font-medium text-danger">
                        Comisión {formatMoney(item.feeAmount)}
                      </span>
                    ) : null}
                    <span
                      className={`tabular-nums font-bold ${
                        isAdjustment
                          ? item.amount >= 0
                            ? "text-growth"
                            : "text-danger"
                          : "text-ink"
                      }`}
                    >
                      {isAdjustment && item.amount > 0 ? "+" : ""}
                      {formatMoney(item.amount)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      ) : null}

      {formOpen ? (
        <AccountFormModal
          initialAccount={editingAccount}
          onClose={() => {
            setFormOpen(false);
            setEditingAccount(null);
          }}
          onSave={handleSaveAccount}
        />
      ) : null}

      {transferOpen && accounts.length >= 2 ? (
        <TransferModal
          accounts={accounts}
          defaultSourceAccountId={transferSourceId}
          onClose={() => setTransferOpen(false)}
          onConfirmTransfer={handleConfirmTransfer}
        />
      ) : null}

      {reconcilingAccount ? (
        <ReconcileModal
          account={reconcilingAccount}
          onClose={() => setReconcilingAccount(null)}
          onConfirmReconcile={handleConfirmReconcile}
        />
      ) : null}
    </div>
  );
}
