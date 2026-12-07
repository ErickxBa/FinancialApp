"use client";

import { useCallback, useEffect, useState } from "react";
import { Delete, KeyRound, Lock, LogOut } from "lucide-react";
import { Card } from "@/shared/components/ui/Card";
import { Button } from "@/shared/components/ui/Button";
import {
  createPinRecord,
  isValidPinFormat,
  savePinRecord,
  setSessionUnlocked,
  verifyQuickPin,
} from "@/features/auth/services/pinCrypto";
import type { StoredPinRecord } from "@/features/auth/types";

interface QuickPinGateProps {
  userId: string;
  userEmail: string | null;
  existingRecord: StoredPinRecord | null;
  onUnlocked: () => void;
  onSignOut: () => void;
}

const KEYPAD_DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;

export function QuickPinGate({
  userId,
  userEmail,
  existingRecord,
  onUnlocked,
  onSignOut,
}: QuickPinGateProps) {
  const isSetupMode = existingRecord === null;
  const [setupStep, setSetupStep] = useState<"create" | "confirm">("create");
  const [firstPin, setFirstPin] = useState("");
  const [pinInput, setPinInput] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleDigit = useCallback(
    (digit: string) => {
      if (busy) {
        return;
      }
      setErrorMessage(null);
      setPinInput((prev) => (prev.length < 4 ? `${prev}${digit}` : prev));
    },
    [busy]
  );

  const handleBackspace = useCallback(() => {
    if (busy) {
      return;
    }
    setErrorMessage(null);
    setPinInput((prev) => prev.slice(0, -1));
  }, [busy]);

  const submitCompletedPin = useCallback(
    async (completedPin: string) => {
      if (!isValidPinFormat(completedPin)) {
        return;
      }

      if (isSetupMode) {
        if (setupStep === "create") {
          setFirstPin(completedPin);
          setPinInput("");
          setSetupStep("confirm");
          return;
        }

        if (completedPin !== firstPin) {
          setErrorMessage("Los PIN no coinciden. Vuelve a intentarlo.");
          setFirstPin("");
          setPinInput("");
          setSetupStep("create");
          return;
        }

        setBusy(true);
        const record = await createPinRecord(completedPin, userId);
        savePinRecord(userId, record);
        setSessionUnlocked(userId, true);
        setBusy(false);
        onUnlocked();
        return;
      }

      setBusy(true);
      const valid = await verifyQuickPin(completedPin, existingRecord, userId);
      setBusy(false);

      if (!valid) {
        setErrorMessage("PIN incorrecto. Intenta nuevamente.");
        setPinInput("");
        return;
      }

      setSessionUnlocked(userId, true);
      onUnlocked();
    },
    [existingRecord, firstPin, isSetupMode, onUnlocked, setupStep, userId]
  );

  useEffect(() => {
    if (pinInput.length === 4) {
      void submitCompletedPin(pinInput);
    }
  }, [pinInput, submitCompletedPin]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (/^\d$/.test(event.key)) {
        handleDigit(event.key);
      } else if (event.key === "Backspace") {
        handleBackspace();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleDigit, handleBackspace]);

  const title = isSetupMode
    ? setupStep === "create"
      ? "Crea tu PIN rápido de 4 dígitos"
      : "Confirma tu PIN rápido"
    : "Desbloqueo rápido con PIN";

  const subtitle = isSetupMode
    ? "Te permitirá entrar rápido desde tu móvil sin escribir tu contraseña cada vez."
    : userEmail
      ? `Sesión activa: ${userEmail}`
      : "Ingresa tu PIN de 4 dígitos para continuar.";

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-8">
      <Card className="w-full max-w-sm">
        <div className="flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand/15 text-brand">
            {isSetupMode ? (
              <KeyRound className="h-6 w-6" />
            ) : (
              <Lock className="h-6 w-6" />
            )}
          </div>
          <h1 className="text-base font-bold text-ink">{title}</h1>
          <p className="mt-1 text-xs text-ink-muted">{subtitle}</p>

          <div
            className="my-6 flex items-center gap-4"
            aria-label="Indicador de dígitos del PIN"
          >
            {[0, 1, 2, 3].map((index) => {
              const filled = index < pinInput.length;
              return (
                <span
                  key={index}
                  className={`h-4 w-4 rounded-full border-2 transition-all ${
                    filled
                      ? "scale-110 border-brand bg-brand"
                      : "border-surface-border bg-canvas"
                  }`}
                />
              );
            })}
          </div>

          {errorMessage ? (
            <p
              role="alert"
              className="mb-4 text-xs font-medium text-danger"
            >
              {errorMessage}
            </p>
          ) : (
            <p className="mb-4 text-[11px] text-ink-muted">
              {busy ? "Verificando PIN..." : "Usa el teclado numérico"}
            </p>
          )}

          <div className="grid w-full max-w-[240px] grid-cols-3 gap-3">
            {KEYPAD_DIGITS.map((digit) => (
              <button
                key={digit}
                type="button"
                disabled={busy}
                onClick={() => handleDigit(digit)}
                className="tabular-nums flex h-14 items-center justify-center rounded-2xl border border-surface-border bg-canvas text-lg font-bold text-ink transition-colors hover:border-brand/50 active:scale-95 disabled:opacity-50"
              >
                {digit}
              </button>
            ))}

            <div />

            <button
              type="button"
              disabled={busy}
              onClick={() => handleDigit("0")}
              className="tabular-nums flex h-14 items-center justify-center rounded-2xl border border-surface-border bg-canvas text-lg font-bold text-ink transition-colors hover:border-brand/50 active:scale-95 disabled:opacity-50"
            >
              0
            </button>

            <button
              type="button"
              disabled={busy || pinInput.length === 0}
              onClick={handleBackspace}
              aria-label="Borrar dígito"
              className="flex h-14 items-center justify-center rounded-2xl border border-surface-border bg-canvas text-ink-muted transition-colors hover:text-ink active:scale-95 disabled:opacity-40"
            >
              <Delete className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-6 w-full border-t border-surface-border pt-4">
            <Button
              variant="ghost"
              size="sm"
              fullWidth
              onClick={onSignOut}
              className="text-danger hover:bg-danger/10 hover:text-danger"
            >
              <LogOut className="h-3.5 w-3.5" />
              Cerrar sesión y usar correo
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
