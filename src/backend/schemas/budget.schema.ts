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
