import {
  accountActivityRowSchema,
  accountRowSchema,
  reconcileRpcResultSchema,
  transferRpcResultSchema,
} from "@backend/schemas/account.schema";
import { requireAuthenticatedServerClient } from "@backend/repositories/supabase.server";
import type {
  Account,
  AccountActivityItem,
  AccountFormInput,
  ReconcileFormInput,
  ReconciliationExecutionResult,
  TransferExecutionResult,
  TransferFormInput,
} from "@shared/types";
import { roundCurrency } from "@shared/utils/math";

function mapAccountRow(raw: unknown): Account {
  const row = accountRowSchema.parse(raw);
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    accountType: row.account_type,
    institution: row.institution,
    balance: roundCurrency(row.balance),
    interbankFee: roundCurrency(row.interbank_fee),
    isArchived: row.is_archived,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapActivityRow(raw: unknown): AccountActivityItem {
  const row = accountActivityRowSchema.parse(raw);
  return {
    id: row.id,
    accountId: row.account_id,
    targetAccountId: row.target_account_id,
    transactionType: row.transaction_type,
    amount: roundCurrency(row.amount),
    feeAmount: roundCurrency(row.fee_amount),
    description: row.description,
    notes: row.notes,
    occurredAt: row.occurred_at,
  };
}

export const accountRepository = {
  async listActive(): Promise<Account[]> {
    const { supabase } = await requireAuthenticatedServerClient();
    const { data, error } = await supabase
      .from("accounts")
      .select("*")
      .eq("is_archived", false)
      .order("created_at", { ascending: true });

    if (error) {
      throw new Error("No se pudieron cargar las cuentas.");
    }

    return (data ?? []).map(mapAccountRow);
  },

  async listRecentActivity(): Promise<AccountActivityItem[]> {
    const { supabase } = await requireAuthenticatedServerClient();
    const { data, error } = await supabase
      .from("transactions")
      .select(
        "id, account_id, target_account_id, transaction_type, amount, fee_amount, description, notes, occurred_at"
      )
      .in("transaction_type", ["TRANSFER", "ADJUSTMENT"])
      .order("occurred_at", { ascending: false })
      .limit(12);

    if (error) {
      throw new Error("No se pudieron cargar los movimientos recientes.");
    }

    return (data ?? []).map(mapActivityRow);
  },

  async create(input: AccountFormInput): Promise<Account> {
    const { supabase, userId } = await requireAuthenticatedServerClient();
    const { data, error } = await supabase
      .from("accounts")
      .insert({
        user_id: userId,
        name: input.name,
        account_type: input.accountType,
        institution: input.institution,
        balance: roundCurrency(input.balance),
        interbank_fee: roundCurrency(input.interbankFee),
      })
      .select("*")
      .single();

    if (error || !data) {
      throw new Error("No se pudo crear la cuenta.");
    }

    return mapAccountRow(data);
  },

  async update(accountId: string, input: AccountFormInput): Promise<Account> {
    const { supabase } = await requireAuthenticatedServerClient();
    const { data, error } = await supabase
      .from("accounts")
      .update({
        name: input.name,
        account_type: input.accountType,
        institution: input.institution,
        balance: roundCurrency(input.balance),
        interbank_fee: roundCurrency(input.interbankFee),
      })
      .eq("id", accountId)
      .select("*")
      .single();

    if (error || !data) {
      throw new Error("No se pudo actualizar la cuenta.");
    }

    return mapAccountRow(data);
  },

  async deleteOrArchive(accountId: string): Promise<"deleted" | "archived"> {
    const { supabase } = await requireAuthenticatedServerClient();
    const { error } = await supabase
      .from("accounts")
      .delete()
      .eq("id", accountId);

    if (!error) {
      return "deleted";
    }

    const { error: archiveError } = await supabase
      .from("accounts")
      .update({ is_archived: true })
      .eq("id", accountId);

    if (archiveError) {
      throw new Error("No se pudo eliminar ni archivar la cuenta.");
    }

    return "archived";
  },

  async executeTransferRpc(
    input: TransferFormInput
  ): Promise<TransferExecutionResult> {
    const { supabase } = await requireAuthenticatedServerClient();
    const { data, error } = await supabase.rpc("execute_account_transfer", {
      p_source_account_id: input.sourceAccountId,
      p_target_account_id: input.targetAccountId,
      p_amount: roundCurrency(input.amount),
      p_description: input.description ?? "",
      p_notes: input.notes ? input.notes : null,
    });

    if (error) {
      throw new Error(error.message || "No se pudo completar la transferencia.");
    }

    const parsed = transferRpcResultSchema.parse(data);
    return {
      transactionId: parsed.transaction_id,
      sourceAccountId: parsed.source_account_id,
      targetAccountId: parsed.target_account_id,
      amount: roundCurrency(parsed.amount),
      feeAmount: roundCurrency(parsed.fee_amount),
      totalDebited: roundCurrency(parsed.total_debited),
      sourceNewBalance: roundCurrency(parsed.source_new_balance),
      targetNewBalance: roundCurrency(parsed.target_new_balance),
    };
  },

  async reconcileBalanceRpc(
    input: ReconcileFormInput
  ): Promise<ReconciliationExecutionResult> {
    const { supabase } = await requireAuthenticatedServerClient();
    const { data, error } = await supabase.rpc("reconcile_account_balance", {
      p_account_id: input.accountId,
      p_real_balance: roundCurrency(input.realBalance),
      p_notes: input.notes ? input.notes : null,
    });

    if (error) {
      throw new Error(error.message || "No se pudo cuadrar el saldo real.");
    }

    const parsed = reconcileRpcResultSchema.parse(data);
    return {
      reconciled: parsed.reconciled,
      accountId: parsed.account_id,
      previousBalance: roundCurrency(parsed.previous_balance),
      newBalance: roundCurrency(parsed.new_balance),
      delta: roundCurrency(parsed.delta),
      transactionId: parsed.transaction_id,
    };
  },
};
