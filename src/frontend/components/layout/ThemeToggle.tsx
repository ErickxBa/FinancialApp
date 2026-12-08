"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@frontend/providers/ThemeProvider";
import { Button } from "@frontend/components/ui/Button";

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { resolvedTheme, toggleTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={toggleTheme}
      aria-label={isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
      title={isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
    >
      {isDark ? (
        <Sun className="h-4 w-4 text-vault" />
      ) : (
        <Moon className="h-4 w-4 text-brand" />
      )}
      {!compact ? (
        <span>{isDark ? "Modo claro" : "Modo oscuro"}</span>
      ) : null}
    </Button>
  );
}
