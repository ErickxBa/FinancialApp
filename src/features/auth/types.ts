import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Ingresa un correo electrónico válido."),
  password: z
    .string()
    .min(6, "La contraseña debe tener al menos 6 caracteres."),
});

export const registerSchema = loginSchema.extend({
  fullName: z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres.")
    .max(80, "El nombre es demasiado largo."),
});

export const quickPinSchema = z
  .string()
  .regex(/^\d{4}$/, "El PIN debe tener exactamente 4 dígitos numéricos.");

export const storedPinRecordSchema = z.object({
  salt: z.string().min(16),
  hash: z.string().min(32),
  createdAt: z.string().min(1),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type StoredPinRecord = z.infer<typeof storedPinRecordSchema>;

export interface AuthUserSummary {
  id: string;
  email: string | null;
  fullName: string | null;
}
