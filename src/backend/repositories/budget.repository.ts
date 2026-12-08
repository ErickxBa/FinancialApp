import {
  categoryRowSchema,
  profileBudgetRowSchema,
} from "@backend/schemas/budget.schema";
import { requireAuthenticatedServerClient } from "@backend/repositories/supabase.server";
import { DEFAULT_BUDGET_NUMBERS } from "@shared/constants/finance.constants";
import type { BudgetCategory, MonthlyProfileTargets } from "@shared/types";
import {
  addCurrency,
  roundCurrency,
  subtractCurrency,
  sumCurrency,
} from "@shared/utils/math";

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

  async updateFixedCommitments(
    utilitiesAmount: number,
    subscriptionsAmount: number
  ): Promise<BudgetCategory[]> {
    const { supabase, userId } = await requireAuthenticatedServerClient();
    const [targets, categories] = await Promise.all([
      this.getProfileTargets(),
      this.listCategories(),
    ]);

    const normalizedUtilities = roundCurrency(utilitiesAmount);
    const normalizedSubscriptions = roundCurrency(subscriptionsAmount);

    const frozenTotal = sumCurrency(
      categories
        .filter((c) => c.bucketType === "FROZEN")
        .map((c) => c.monthlyBudget)
    );
    const investmentTotal = sumCurrency(
      categories
        .filter((c) => c.bucketType === "INVESTMENT")
        .map((c) => c.monthlyBudget)
    );
    const effectiveFrozen =
      frozenTotal > 0 ? frozenTotal : targets.monthlyFrozenTarget;
    const effectiveInvestment =
      investmentTotal > 0 ? investmentTotal : targets.monthlyInvestmentTarget;

    const totalCommittedAndInvested = addCurrency(
      addCurrency(normalizedUtilities, normalizedSubscriptions),
      addCurrency(effectiveFrozen, effectiveInvestment)
    );

    if (
      subtractCurrency(targets.monthlyIncome, totalCommittedAndInvested) < 0
    ) {
      throw new Error(
        "La suma de compromisos e inversión supera tu ingreso mensual disponible."
      );
    }

    const fixedCategories = categories.filter((c) => c.bucketType === "FIXED");
    const utilitiesCategory =
      fixedCategories.find((c) => c.name.toLowerCase().includes("servicio")) ??
      fixedCategories[0];
    const subscriptionsCategory =
      fixedCategories.find((c) =>
        c.name.toLowerCase().includes("suscrip")
      ) ?? fixedCategories[1];

    if (utilitiesCategory) {
      const { error } = await supabase
        .from("categories")
        .update({ monthly_budget: normalizedUtilities })
        .eq("id", utilitiesCategory.id)
        .eq("user_id", userId);

      if (error) {
        throw new Error("No se pudo actualizar el presupuesto de servicios.");
      }
    }

    if (subscriptionsCategory) {
      const { error } = await supabase
        .from("categories")
        .update({ monthly_budget: normalizedSubscriptions })
        .eq("id", subscriptionsCategory.id)
        .eq("user_id", userId);

      if (error) {
        throw new Error(
          "No se pudo actualizar el presupuesto de suscripciones."
        );
      }
    }

    return this.listCategories();
  },
};
