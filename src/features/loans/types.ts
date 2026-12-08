import { z } from "zod";

export const LOAN_STATUS_VALUES = ["ACTIVE", "PARTIAL", "PAID"] as const;

export type LoanStatus = (typeof LOAN_STATUS_VALUES)[number];

export const LOAN_STATUS_LABELS: Record<LoanStatus, string> = {
  ACTIVE: "Activo",
  PARTIAL: "Abono parcial",
  PAID: "Pagado",
};

export const createLoanFormSchema = z
  .object({
    sourceAccountId: z.string().min(1, "Selecciona la cuenta de origen."),
    borrowerName: z
      .string()
      .trim()
      .min(2, "El nombre de la persona debe tener al menos 2 caracteres.")
      .max(80, "El nombre no debe superar 80 caracteres."),
    principalAmount: z.coerce
      .number({ invalid_type_error: "Ingresa un monto numérico válido." })
      .positive("El monto prestado debe ser mayor a $0.00.")
      .max(9999999, "El monto supera el límite permitido."),
    loanDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "La fecha del préstamo es obligatoria."),
    dueDate: z
      .string()
      .trim()
      .optional()
      .transform((val) => (val && val.length > 0 ? val : null))
      .refine(
        (val) => val === null || /^\d{4}-\d{2}-\d{2}$/.test(val),
        "Formato de fecha límite inválido."
      ),
    notes: z
      .string()
      .trim()
      .max(300, "Las notas no deben superar 300 caracteres.")
      .optional()
      .default(""),
  })
  .refine((data) => data.dueDate === null || data.dueDate >= data.loanDate, {
    message:
      "La fecha límite debe ser igual o posterior a la fecha del préstamo.",
    path: ["dueDate"],
  });

export const repayLoanFormSchema = z.object({
  loanId: z.string().min(1, "Selecciona un préstamo."),
  targetAccountId: z.string().min(1, "Selecciona la cuenta de destino."),
  repaymentAmount: z.coerce
    .number({ invalid_type_error: "Ingresa un monto numérico válido." })
    .positive("El abono debe ser mayor a $0.00."),
  notes: z
    .string()
    .trim()
    .max(300, "Las notas no deben superar 300 caracteres.")
    .optional()
    .default(""),
});

export const loanRowSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  source_account_id: z.string(),
  borrower_name: z.string(),
  principal_amount: z.coerce.number(),
  remaining_balance: z.coerce.number(),
  loan_date: z.string(),
  due_date: z.string().nullable(),
  status: z.enum(LOAN_STATUS_VALUES),
  notes: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

export const createLoanRpcResultSchema = z.object({
  loan_id: z.string(),
  transaction_id: z.string(),
  source_account_id: z.string(),
  source_new_balance: z.coerce.number(),
  borrower_name: z.string(),
  principal_amount: z.coerce.number(),
  remaining_balance: z.coerce.number(),
  status: z.enum(LOAN_STATUS_VALUES),
});

export const repayLoanRpcResultSchema = z.object({
  loan_id: z.string(),
  transaction_id: z.string(),
  target_account_id: z.string(),
  target_new_balance: z.coerce.number(),
  repayment_amount: z.coerce.number(),
  remaining_balance: z.coerce.number(),
  status: z.enum(LOAN_STATUS_VALUES),
});

export type CreateLoanFormInput = z.infer<typeof createLoanFormSchema>;
export type RepayLoanFormInput = z.infer<typeof repayLoanFormSchema>;

export interface PersonalLoan {
  id: string;
  userId: string;
  sourceAccountId: string;
  borrowerName: string;
  principalAmount: number;
  remainingBalance: number;
  loanDate: string;
  dueDate: string | null;
  status: LoanStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LoanSummary {
  totalReceivableBalance: number;
  totalPrincipalLent: number;
  totalRecoveredAmount: number;
  activeOrPartialCount: number;
  paidCount: number;
}

export interface LoanDueStatus {
  label: string;
  tone: "muted" | "vault" | "danger" | "growth";
  daysRemaining: number | null;
}
