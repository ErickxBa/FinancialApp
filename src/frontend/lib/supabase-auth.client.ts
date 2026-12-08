"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { AuthUserSummary, LoginInput, RegisterInput } from "@shared/types";

function getBrowserAuthClient() {
  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co";
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-anon-key";
  return createBrowserClient(url, anonKey);
}

export interface AuthActionResult {
  errorMessage: string | null;
}

export async function signInWithEmail(
  input: LoginInput
): Promise<AuthActionResult> {
  const supabase = getBrowserAuthClient();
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
  const supabase = getBrowserAuthClient();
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
  const supabase = getBrowserAuthClient();
  await supabase.auth.signOut();
}

export function subscribeToAuthChanges(
  onUserChange: (user: AuthUserSummary | null) => void
): () => void {
  const supabase = getBrowserAuthClient();
  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((_event, session) => {
    if (session?.user) {
      const metaName = session.user.user_metadata?.full_name;
      onUserChange({
        id: session.user.id,
        email: session.user.email ?? null,
        fullName: typeof metaName === "string" ? metaName : null,
      });
    } else {
      onUserChange(null);
    }
  });

  return () => subscription.unsubscribe();
}
