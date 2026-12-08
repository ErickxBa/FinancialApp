import {
  logExpenseRpcResultSchema,
  quickShortcutRowSchema,
  transactionRowSchema,
  undoExpenseRpcResultSchema,
} from "@backend/schemas/transaction.schema";
import { requireAuthenticatedServerClient } from "@backend/repositories/supabase.server";
import {
  SHORTCUT_ICON_VALUES,
  type BudgetCategory,
  type ExpenseTransaction,
  type QuickExpenseFormInput,
  type QuickShortcut,
  type QuickShortcutFormInput,
  type ShortcutIconName,
} from "@shared/types";
import { roundCurrency } from "@shared/utils/math";

function normalizeShortcutIcon(raw: string): ShortcutIconName {
  return (SHORTCUT_ICON_VALUES as readonly string[]).includes(raw)
    ? (raw as ShortcutIconName)
    : "tag";
}

export const transactionRepository = {
  async listByMonth(monthKey: string): Promise<ExpenseTransaction[]> {
    const match = /^(\d{4})-(\d{2})$/.exec(monthKey);
    if (!match) {
      return [];
    }
    const year = Number(match[1]);
    const monthIdx = Number(match[2]) - 1;
    const start = new Date(Date.UTC(year, monthIdx, 1, 0, 0, 0));
    const end = new Date(Date.UTC(year, monthIdx + 1, 1, 0, 0, 0));

    const { supabase } = await requireAuthenticatedServerClient();
    const { data, error } = await supabase
      .from("transactions")
      .select(
        "id, user_id, account_id, category_id, transaction_type, amount, fee_amount, description, notes, occurred_at"
      )
      .gte("occurred_at", start.toISOString())
      .lt("occurred_at", end.toISOString())
      .order("occurred_at", { ascending: false });

    if (error) {
      throw new Error("No se pudieron cargar los movimientos del mes.");
    }

    return (data ?? []).map((raw) => {
      const row = transactionRowSchema.parse(raw);
      return {
        id: row.id,
        userId: row.user_id,
        accountId: row.account_id,
        categoryId: row.category_id,
        transactionType: row.transaction_type,
        amount: roundCurrency(row.amount),
        feeAmount: roundCurrency(row.fee_amount),
        description: row.description,
        notes: row.notes,
        occurredAt: row.occurred_at,
      };
    });
  },

  async logExpenseRpc(
    input: QuickExpenseFormInput
  ): Promise<ExpenseTransaction> {
    const { supabase, userId } = await requireAuthenticatedServerClient();
    const { data, error } = await supabase.rpc("log_quick_expense", {
      p_account_id: input.accountId,
      p_category_id: input.categoryId,
      p_amount: roundCurrency(input.amount),
      p_description: input.description ?? "",
      p_notes: input.notes ? input.notes : null,
      p_occurred_at: new Date().toISOString(),
    });

    if (error) {
      throw new Error(error.message || "No se pudo registrar el gasto.");
    }

    const parsed = logExpenseRpcResultSchema.parse(data);
    return {
      id: parsed.transaction_id,
      userId,
      accountId: parsed.account_id,
      categoryId: parsed.category_id,
      transactionType: "EXPENSE",
      amount: roundCurrency(parsed.amount),
      feeAmount: 0,
      description: parsed.description,
      notes: parsed.notes,
      occurredAt: parsed.occurred_at,
    };
  },

  async undoExpenseRpc(transactionId: string): Promise<number> {
    const { supabase } = await requireAuthenticatedServerClient();
    const { data, error } = await supabase.rpc("undo_expense_transaction", {
      p_transaction_id: transactionId,
    });

    if (error) {
      throw new Error(error.message || "No se pudo deshacer el gasto.");
    }

    const parsed = undoExpenseRpcResultSchema.parse(data);
    return roundCurrency(parsed.restored_amount);
  },

  async listShortcuts(): Promise<QuickShortcut[]> {
    const { supabase } = await requireAuthenticatedServerClient();
    const { data, error } = await supabase
      .from("quick_shortcuts")
      .select(
        "id, user_id, label, amount, category_id, account_id, icon, sort_order"
      )
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });

    if (error) {
      throw new Error("No se pudieron cargar los atajos rápidos.");
    }

    return (data ?? []).map((raw) => {
      const row = quickShortcutRowSchema.parse(raw);
      return {
        id: row.id,
        userId: row.user_id,
        label: row.label,
        amount: roundCurrency(row.amount),
        categoryId: row.category_id,
        accountId: row.account_id,
        icon: normalizeShortcutIcon(row.icon),
        sortOrder: row.sort_order,
      };
    });
  },

  async createShortcut(
    input: QuickShortcutFormInput,
    sortOrder: number
  ): Promise<QuickShortcut> {
    const { supabase, userId } = await requireAuthenticatedServerClient();
    const { data, error } = await supabase
      .from("quick_shortcuts")
      .insert({
        user_id: userId,
        label: input.label,
        amount: roundCurrency(input.amount),
        category_id: input.categoryId,
        account_id: input.accountId,
        icon: input.icon,
        sort_order: sortOrder,
      })
      .select(
        "id, user_id, label, amount, category_id, account_id, icon, sort_order"
      )
      .single();

    if (error || !data) {
      throw new Error("No se pudo crear el atajo rápido.");
    }

    const row = quickShortcutRowSchema.parse(data);
    return {
      id: row.id,
      userId: row.user_id,
      label: row.label,
      amount: roundCurrency(row.amount),
      categoryId: row.category_id,
      accountId: row.account_id,
      icon: normalizeShortcutIcon(row.icon),
      sortOrder: row.sort_order,
    };
  },

  async deleteShortcut(shortcutId: string): Promise<void> {
    const { supabase } = await requireAuthenticatedServerClient();
    const { error } = await supabase
      .from("quick_shortcuts")
      .delete()
      .eq("id", shortcutId);

    if (error) {
      throw new Error("No se pudo eliminar el atajo rápido.");
    }
  },

  async seedDefaultShortcuts(
    categories: readonly BudgetCategory[],
    defaultAccountId: string | null
  ): Promise<QuickShortcut[]> {
    const { supabase, userId } = await requireAuthenticatedServerClient();
    const essentialCategory =
      categories.find((c) => c.bucketType === "ESSENTIAL")?.id ??
      categories[0]?.id ??
      null;
    const lifestyleCategory =
      categories.find((c) => c.bucketType === "LIFESTYLE")?.id ??
      essentialCategory;

    const rows = [
      {
        user_id: userId,
        label: "Metro de Quito",
        amount: 0.45,
        category_id: essentialCategory,
        account_id: defaultAccountId,
        icon: "train",
        sort_order: 1,
      },
      {
        user_id: userId,
        label: "Café",
        amount: 1.5,
        category_id: lifestyleCategory,
        account_id: defaultAccountId,
        icon: "coffee",
        sort_order: 2,
      },
      {
        user_id: userId,
        label: "Almuerzo",
        amount: 3.5,
        category_id: essentialCategory,
        account_id: defaultAccountId,
        icon: "utensils",
        sort_order: 3,
      },
    ];

    const { data, error } = await supabase
      .from("quick_shortcuts")
      .insert(rows)
      .select(
        "id, user_id, label, amount, category_id, account_id, icon, sort_order"
      );

    if (error) {
      throw new Error("No se pudieron inicializar los atajos predeterminados.");
    }

    return (data ?? []).map((raw) => {
      const row = quickShortcutRowSchema.parse(raw);
      return {
        id: row.id,
        userId: row.user_id,
        label: row.label,
        amount: roundCurrency(row.amount),
        categoryId: row.category_id,
        accountId: row.account_id,
        icon: normalizeShortcutIcon(row.icon),
        sortOrder: row.sort_order,
      };
    });
  },
};
