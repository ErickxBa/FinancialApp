import { z } from "zod";
import { BUCKET_TYPE_VALUES } from "@shared/types";

export const profileBudgetRowSchema = z.object({
  monthly_income: z.coerce.number(),
  monthly_investment_target: z.coerce.number(),
  monthly_frozen_target: z.coerce.number(),
});

export const categoryRowSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  name: z.string(),
  bucket_type: z.enum(BUCKET_TYPE_VALUES),
  monthly_budget: z.coerce.number(),
  icon: z.string(),
  color: z.string(),
  is_system: z.boolean(),
});

export const updateCommitmentsSchema = z.object({
  utilitiesAmount: z.coerce
    .number({ invalid_type_error: "Ingresa un monto válido para servicios." })
    .min(0, "El monto de servicios no puede ser negativo.")
    .max(99999, "El monto supera el límite permitido."),
  subscriptionsAmount: z.coerce
    .number({
      invalid_type_error: "Ingresa un monto válido para suscripciones.",
    })
    .min(0, "El monto de suscripciones no puede ser negativo.")
    .max(99999, "El monto supera el límite permitido."),
  confirmLiquidityImpact: z.literal(true, {
    errorMap: () => ({
      message:
        "Debes confirmar que el cambio ajusta tu liquidez operable diaria.",
    }),
  }),
});

export type UpdateCommitmentsInput = z.infer<typeof updateCommitmentsSchema>;
