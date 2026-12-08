import { z } from "zod";
import {
  AMORTIZATION_SYSTEM_VALUES,
  BANK_LOAN_STATUS_VALUES,
} from "@shared/types";

export const createBankLoanSchema = z.object({
  bankName: z
    .string()
    .trim()
    .min(2, "Ingresa el nombre del banco o entidad.")
    .max(80, "El nombre no debe superar 80 caracteres."),
  purpose: z
    .string()
    .trim()
    .max(120, "El propósito no debe superar 120 caracteres.")
    .optional()
    .default(""),
  principalAmount: z.coerce
    .number({ invalid_type_error: "Ingresa un monto válido." })
    .positive("El monto del crédito debe ser mayor a $0.00.")
    .max(9999999, "El monto supera el límite permitido."),
  annualInterestRate: z.coerce
    .number({ invalid_type_error: "Ingresa una tasa anual válida." })
    .min(0, "La tasa no puede ser negativa.")
    .max(200, "La tasa anual es demasiado alta."),
  termMonths: z.coerce
    .number({ invalid_type_error: "Ingresa un plazo en meses válido." })
    .int("El plazo debe ser un número entero de meses.")
    .min(1, "El plazo mínimo es 1 mes.")
    .max(360, "El plazo máximo es 360 meses."),
  amortizationSystem: z.enum(AMORTIZATION_SYSTEM_VALUES),
  nextDueDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Selecciona la próxima fecha de pago."),
});

export const payBankLoanInstallmentSchema = z.object({
  loanId: z.string().min(1, "Selecciona un crédito bancario."),
  accountId: z.string().min(1, "Selecciona la cuenta de pago."),
  totalAmount: z.coerce.number().positive("El monto total debe ser mayor a 0."),
  principalAmount: z.coerce.number().min(0),
  interestAmount: z.coerce.number().min(0),
});

export const bankLoanRowSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  bank_name: z.string(),
  purpose: z.string(),
  principal_amount: z.coerce.number(),
  annual_interest_rate: z.coerce.number(),
  term_months: z.coerce.number().int(),
  amortization_system: z.enum(AMORTIZATION_SYSTEM_VALUES),
  monthly_installment: z.coerce.number(),
  remaining_principal: z.coerce.number(),
  installments_paid: z.coerce.number().int(),
  next_due_date: z.string(),
  status: z.enum(BANK_LOAN_STATUS_VALUES),
  created_at: z.string(),
});
