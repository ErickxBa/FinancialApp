"use client";

import { calculateProjectedReturn } from "@backend/domain/investment.engine";
import { buildDateForMonth } from "@backend/domain/reminder.engine";
import type {
  Account,
  BudgetCategory,
  InvestmentInstrument,
  QuickShortcut,
  RecurringReminder,
} from "@shared/types";

export const PREVIEW_ACCOUNTS_KEY = "financialapp_preview_accounts_v1";
export const PREVIEW_ACTIVITY_KEY = "financialapp_preview_activity_v1";
export const PREVIEW_TRANSACTIONS_KEY = "financialapp_preview_transactions_v1";
export const PREVIEW_SHORTCUTS_KEY = "financialapp_preview_shortcuts_v1";
export const PREVIEW_INVESTMENTS_KEY = "financialapp_preview_investments_v1";
export const PREVIEW_LOANS_KEY = "financialapp_preview_loans_v1";
export const PREVIEW_REMINDERS_KEY = "financialapp_preview_reminders_v1";

export function buildDefaultPreviewAccounts(userId: string): Account[] {
  const now = new Date().toISOString();
  return [
    {
      id: "preview-pichincha",
      userId,
      name: "Cuenta Principal",
      accountType: "CHECKING",
      institution: "Banco Pichincha",
      balance: 265,
      interbankFee: 0.41,
      isArchived: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "preview-deuna",
      userId,
      name: "Deuna! Pagos",
      accountType: "DIGITAL_WALLET",
      institution: "Deuna!",
      balance: 75,
      interbankFee: 0,
      isArchived: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "preview-cash",
      userId,
      name: "Billetera Efectivo",
      accountType: "CASH",
      institution: "Efectivo",
      balance: 50,
      interbankFee: 0,
      isArchived: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "preview-frozen",
      userId,
      name: "Fondo Familiar Congelado",
      accountType: "FROZEN_SAVINGS",
      institution: "Banco Bolivariano",
      balance: 10,
      interbankFee: 0.41,
      isArchived: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "preview-investment",
      userId,
      name: "Bóveda de Crecimiento",
      accountType: "INVESTMENT_VAULT",
      institution: "Banco Pichincha",
      balance: 200,
      interbankFee: 0,
      isArchived: false,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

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

export function buildDefaultPreviewShortcuts(
  userId: string,
  categories: readonly BudgetCategory[],
  defaultAccountId: string | null
): QuickShortcut[] {
  const essentialCategory =
    categories.find((c) => c.bucketType === "ESSENTIAL")?.id ??
    categories[0]?.id ??
    null;
  const lifestyleCategory =
    categories.find((c) => c.bucketType === "LIFESTYLE")?.id ??
    essentialCategory;

  return [
    {
      id: "preview-shortcut-1",
      userId,
      label: "Metro de Quito",
      amount: 0.45,
      categoryId: essentialCategory,
      accountId: defaultAccountId,
      icon: "train",
      sortOrder: 1,
    },
    {
      id: "preview-shortcut-2",
      userId,
      label: "Café",
      amount: 1.5,
      categoryId: lifestyleCategory,
      accountId: defaultAccountId,
      icon: "coffee",
      sortOrder: 2,
    },
    {
      id: "preview-shortcut-3",
      userId,
      label: "Almuerzo",
      amount: 3.5,
      categoryId: essentialCategory,
      accountId: defaultAccountId,
      icon: "utensils",
      sortOrder: 3,
    },
  ];
}

export function buildDefaultPreviewInvestments(
  userId: string
): InvestmentInstrument[] {
  const now = new Date().toISOString();
  const startDate = now.slice(0, 10);
  const nextYear = new Date();
  nextYear.setFullYear(nextYear.getFullYear() + 1);
  const maturityDate = nextYear.toISOString().slice(0, 10);

  return [
    {
      id: "preview-inv-emergency",
      userId,
      accountId: "preview-investment",
      name: "Fondo de Emergencia Líquido",
      instrumentType: "EMERGENCY_LIQUID",
      principalInvested: 80,
      annualYieldRate: 4.5,
      startDate,
      maturityDate: null,
      projectedReturn: calculateProjectedReturn(80, 4.5, startDate, null),
      status: "ACTIVE",
      notes: "Aporte mensual sugerido: $80.00",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "preview-inv-growth",
      userId,
      accountId: "preview-investment",
      name: "Póliza de Crecimiento",
      instrumentType: "FIXED_TERM",
      principalInvested: 120,
      annualYieldRate: 8.2,
      startDate,
      maturityDate,
      projectedReturn: calculateProjectedReturn(
        120,
        8.2,
        startDate,
        maturityDate
      ),
      status: "ACTIVE",
      notes: "Aporte mensual sugerido: $120.00",
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function buildDefaultPreviewReminders(
  userId: string,
  categories: readonly BudgetCategory[],
  defaultAccountId: string | null,
  referenceDate: Date = new Date()
): RecurringReminder[] {
  const utilitiesCategory =
    categories.find((c) => c.name === "Servicios Básicos")?.id ??
    categories.find((c) => c.bucketType === "FIXED")?.id ??
    null;
  const subscriptionsCategory =
    categories.find((c) => c.name === "Suscripciones Digitales")?.id ??
    utilitiesCategory;

  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth();

  return [
    {
      id: "preview-rem-1",
      userId,
      title: "Servicios Básicos",
      amount: 60,
      dueDay: 5,
      nextDueDate: buildDateForMonth(year, month, 5),
      categoryId: utilitiesCategory,
      accountId: defaultAccountId,
      lastPaidMonth: null,
      isActive: true,
      notes: "Agua, luz e internet mensual",
    },
    {
      id: "preview-rem-2",
      userId,
      title: "Suscripciones (Google, Spotify, Netflix)",
      amount: 15,
      dueDay: 15,
      nextDueDate: buildDateForMonth(year, month, 15),
      categoryId: subscriptionsCategory,
      accountId: defaultAccountId,
      lastPaidMonth: null,
      isActive: true,
      notes: "Paquete mensual de suscripciones digitales",
    },
  ];
}
