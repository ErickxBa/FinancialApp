"use client";

import { Eye, EyeOff } from "lucide-react";
import { usePrivacyMode } from "@frontend/providers/PrivacyProvider";
import { Button } from "@frontend/components/ui/Button";

export function PrivacyToggle({ compact = false }: { compact?: boolean }) {
  const { isPrivacyMasked, togglePrivacy, lastAutoLockReason } =
    usePrivacyMode();

  const label = isPrivacyMasked
    ? "Mostrar montos"
    : "Ocultar montos (Privacidad)";

  const title =
    isPrivacyMasked && lastAutoLockReason === "inactivity"
      ? "Modo privacidad activado por inactividad (45s). Clic para mostrar."
      : isPrivacyMasked && lastAutoLockReason === "visibility"
        ? "Modo privacidad activado al cambiar de pestaña. Clic para mostrar."
        : label;

  return (
    <Button
      variant={isPrivacyMasked ? "primary" : "secondary"}
      size="sm"
      onClick={togglePrivacy}
      aria-label={label}
      aria-pressed={isPrivacyMasked}
      title={title}
    >
      {isPrivacyMasked ? (
        <EyeOff className="h-4 w-4" />
      ) : (
        <Eye className="h-4 w-4 text-brand" />
      )}
      {!compact ? (
        <span>{isPrivacyMasked ? "Privacidad ON" : "Ocultar"}</span>
      ) : null}
    </Button>
  );
}
