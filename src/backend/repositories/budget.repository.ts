import {
  categoryRowSchema,
  profileBudgetRowSchema,
} from "@backend/schemas/budget.schema";
import { requireAuthenticatedServerClient } from "@backend/repositories/supabase.server";
import { DEFAULT_BUDGET_NUMBERS } from "@shared/constants/finance.constants";
import type { BudgetCategory, MonthlyProfileTargets } from "@shared/types";
import { roundCurrency } from "@shared/utils/math";

export const budgetRepository = {
  async getProfileTargets(): Promise<MonthlyProfileTargets> {
    const { supabase, userId } = await requireAuthenticatedServerClient();
    const { data, error } = await supabase
      .from("profiles")
      .select(
        "monthly_income, monthly_investment_target, monthly_frozen_target"
      )
      .eq("user_id", userId)
      .maybeSingle();

    if (error || !data) {
      return {
        monthlyIncome: DEFAULT_BUDGET_NUMBERS.monthlyIncome,
        monthlyInvestmentTarget: DEFAULT_BUDGET_NUMBERS.investmentAllocation,
        monthlyFrozenTarget: DEFAULT_BUDGET_NUMBERS.frozenFamily,
      };
    }

    const parsed = profileBudgetRowSchema.parse(data);
    return {
      monthlyIncome: roundCurrency(parsed.monthly_income),
      monthlyInvestmentTarget: roundCurrency(parsed.monthly_investment_target),
      monthlyFrozenTarget: roundCurrency(parsed.monthly_frozen_target),
    };
  },

  async listCategories(): Promise<BudgetCategory[]> {
    const { supabase } = await requireAuthenticatedServerClient();
    const { data, error } = await supabase
      .from("categories")
      .select(
        "id, user_id, name, bucket_type, monthly_budget, icon, color, is_system"
      )
      .order("created_at", { ascending: true });

    if (error) {
      throw new Error("No se pudieron cargar las categorías.");
    }

    return (data ?? []).map((raw) => {
      const row = categoryRowSchema.parse(raw);
      return {
        id: row.id,
        userId: row.user_id,
        name: row.name,
        bucketType: row.bucket_type,
        monthlyBudget: roundCurrency(row.monthly_budget),
        icon: row.icon,
        color: row.color,
        isSystem: row.is_system,
      };
    });
  },
};
