"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Lock, ShieldCheck } from "lucide-react";
import { loginSchema, registerSchema } from "@backend/schemas/auth.schema";
import { ThemeToggle } from "@frontend/components/layout/ThemeToggle";
import { Button } from "@frontend/components/ui/Button";
import { Card } from "@frontend/components/ui/Card";
import { Input } from "@frontend/components/ui/Input";
import {
  signInWithEmail,
  signUpWithEmail,
} from "@frontend/lib/supabase-auth.client";

interface LoginFormProps {
  supabaseConfigured: boolean;
}

export function LoginForm({ supabaseConfigured }: LoginFormProps) {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    if (!supabaseConfigured) {
      setErrorMessage(
        "Configura NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY en .env.local para autenticar."
      );
      return;
    }

    if (mode === "login") {
      const parsed = loginSchema.safeParse({ email, password });
      if (!parsed.success) {
        setErrorMessage(parsed.error.issues[0]?.message ?? "Datos inválidos.");
        return;
      }

      setSubmitting(true);
      const result = await signInWithEmail(parsed.data);
      setSubmitting(false);

      if (result.errorMessage) {
        setErrorMessage(result.errorMessage);
        return;
      }

      router.replace("/");
      router.refresh();
      return;
    }

    const parsed = registerSchema.safeParse({ fullName, email, password });
    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message ?? "Datos inválidos.");
      return;
    }

    setSubmitting(true);
    const result = await signUpWithEmail(parsed.data);
    setSubmitting(false);

    if (result.errorMessage) {
      setErrorMessage(result.errorMessage);
      return;
    }

    setInfoMessage(
      "Cuenta creada. Si tu proyecto requiere confirmación por correo, revisa tu bandeja o inicia sesión."
    );
    setMode("login");
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-10">
      <div className="mb-6 flex w-full max-w-md items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/15 font-bold text-brand">
            F
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-ink">
              FinancialApp
            </h1>
            <p className="text-xs text-ink-muted">
              Presupuesto base cero y crecimiento
            </p>
          </div>
        </div>
        <ThemeToggle compact />
      </div>

      <Card className="w-full max-w-md">
        <div className="mb-5 flex items-center gap-2 text-brand">
          <ShieldCheck className="h-5 w-5" />
          <h2 className="text-base font-bold text-ink">
            {mode === "login" ? "Iniciar sesión" : "Crear cuenta personal"}
          </h2>
        </div>

        {!supabaseConfigured ? (
          <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-vault/40 bg-vault/10 p-3 text-xs text-ink">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-vault" />
            <p>
              Variables de entorno de Supabase no configuradas. Copia{" "}
              <code className="font-mono font-semibold">.env.example</code> a{" "}
              <code className="font-mono font-semibold">.env.local</code> con tus
              credenciales.
            </p>
          </div>
        ) : null}

        {errorMessage ? (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-danger/40 bg-danger/10 p-3 text-xs font-medium text-danger"
          >
            {errorMessage}
          </div>
        ) : null}

        {infoMessage ? (
          <div className="mb-4 rounded-xl border border-growth/40 bg-growth/10 p-3 text-xs font-medium text-growth">
            {infoMessage}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          {mode === "register" ? (
            <Input
              id="fullName"
              label="Nombre completo"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ej. Sebastián"
              autoComplete="name"
              required
            />
          ) : null}

          <Input
            id="email"
            label="Correo electrónico"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="tu@correo.com"
            autoComplete="email"
            required
          />

          <Input
            id="password"
            label="Contraseña"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Mínimo 6 caracteres"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            required
          />

          <Button type="submit" fullWidth size="lg" disabled={submitting}>
            <Lock className="h-4 w-4" />
            {submitting
              ? "Verificando..."
              : mode === "login"
                ? "Entrar a mi cuenta"
                : "Registrar cuenta"}
          </Button>
        </form>

        <div className="mt-5 border-t border-surface-border pt-4 text-center">
          <button
            type="button"
            onClick={() => {
              setMode((prev) => (prev === "login" ? "register" : "login"));
              setErrorMessage(null);
              setInfoMessage(null);
            }}
            className="text-xs font-medium text-brand hover:underline"
          >
            {mode === "login"
              ? "¿Primera vez aquí? Configura tu usuario único"
              : "¿Ya tienes cuenta? Inicia sesión"}
          </button>
        </div>
      </Card>
    </div>
  );
}
