"use client";

import { createSupabaseBrowserClient } from "@/shared/lib/supabase/client";
import { roundCurrency } from "@/shared/utils/math";
import {
  DEFAULT_BUDGET_NUMBERS,
  categoryRowSchema,
  profileBudgetRowSchema,
  type BudgetCategory,
  type MonthlyProfileTargets,
} from "@/features/budget/types";

export function buildDefaultPreviewCategories(userId: string): BudgetCategory[] {
  return [
    {
      id: "cat-fixed-utilities",
      userId,
      name: "Servicios Básicos",
      bucketType: "FIXED",
      monthlyBudget: 60,
      icon: "zap",
      color: "#0F766E",
      isSystem: true,
    },
    {
      id: "cat-fixed-subs",
      userId,
      name: "Suscripciones Digitales",
      bucketType: "FIXED",
      monthlyBudget: 15,
      icon: "tv",
      color: "#0F766E",
      isSystem: true,
    },
    {
      id: "cat-frozen",
      userId,
      name: "Ahorro Congelado Familiar",
      bucketType: "FROZEN",
      monthlyBudget: 10,
      icon: "lock",
      color: "#D97706",
      isSystem: true,
    },
    {
      id: "cat-investment",
      userId,
      name: "Inversión y Crecimiento",
      bucketType: "INVESTMENT",
      monthlyBudget: 200,
      icon: "trending-up",
      color: "#059669",
      isSystem: true,
    },
    {
      id: "cat-essential",
      userId,
      name: "Alimentación y Esenciales",
      bucketType: "ESSENTIAL",
      monthlyBudget: 265,
      icon: "utensils",
      color: "#0F766E",
      isSystem: false,
    },
    {
      id: "cat-lifestyle",
      userId,
      name: "Estilo de Vida y Ocio",
      bucketType: "LIFESTYLE",
      monthlyBudget: 125,
      icon: "coffee",
      color: "#0F766E",
      isSystem: false,
    },
  ];
}

export async function fetchProfileTargets(
  userId: string
): Promise<MonthlyProfileTargets> {
  const supabase = createSupabaseBrowserClient();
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
}

export async function fetchCategories(): Promise<BudgetCategory[]> {
  const supabase = createSupabaseBrowserClient();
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
}
