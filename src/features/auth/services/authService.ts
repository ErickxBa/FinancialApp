"use client";

import { createSupabaseBrowserClient } from "@/shared/lib/supabase/client";
import type { LoginInput, RegisterInput } from "@/features/auth/types";

export interface AuthActionResult {
  errorMessage: string | null;
}

export async function signInWithEmail(
  input: LoginInput
): Promise<AuthActionResult> {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: input.email,
    password: input.password,
  });

  if (error) {
    return {
      errorMessage:
        error.message === "Invalid login credentials"
          ? "Correo o contraseña incorrectos."
          : "No se pudo iniciar sesión. Verifica tus credenciales.",
    };
  }

  return { errorMessage: null };
}

export async function signUpWithEmail(
  input: RegisterInput
): Promise<AuthActionResult> {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      data: {
        full_name: input.fullName,
      },
    },
  });

  if (error) {
    return {
      errorMessage: "No se pudo crear la cuenta. Intenta con otro correo.",
    };
  }

  return { errorMessage: null };
}

export async function signOutUser(): Promise<void> {
  const supabase = createSupabaseBrowserClient();
  await supabase.auth.signOut();
}
