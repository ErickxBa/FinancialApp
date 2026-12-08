"use client";

import type { ReactNode } from "react";
import { Lock, LogOut, Plus } from "lucide-react";
import { DesktopSidebar } from "@/shared/components/layout/DesktopSidebar";
import { BottomNav } from "@/shared/components/layout/BottomNav";
import { ThemeToggle } from "@/shared/components/layout/ThemeToggle";
import { PrivacyToggle } from "@/shared/components/layout/PrivacyToggle";

interface AppShellProps {
  children: ReactNode;
  userEmail?: string | null;
  onLockApp?: () => void;
  onSignOut?: () => void;
  onQuickExpenseClick?: () => void;
}

export function AppShell({
  children,
  userEmail,
  onLockApp,
  onSignOut,
  onQuickExpenseClick,
}: AppShellProps) {
  return (
    <div className="flex min-h-screen bg-canvas text-ink">
      <DesktopSidebar
        onLockApp={onLockApp}
        onSignOut={onSignOut}
        userEmail={userEmail}
      />

      <div className="flex min-w-0 flex-1 flex-col pb-24 md:pb-8">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-surface-border bg-surface/90 px-4 py-3 backdrop-blur md:px-8">
          <div className="flex items-center gap-2.5 md:hidden">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand/15 font-bold text-brand">
              F
            </div>
            <span className="text-sm font-bold tracking-tight">FinancialApp</span>
          </div>

          <div className="hidden md:block">
            <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
              Panel financiero personal
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden md:block">
              <PrivacyToggle />
            </div>
            <div className="md:hidden">
              <PrivacyToggle compact />
            </div>
            {onQuickExpenseClick ? (
              <button
                type="button"
                onClick={onQuickExpenseClick}
                className="hidden h-9 items-center gap-1.5 rounded-xl bg-danger px-3 text-xs font-semibold text-white transition-opacity hover:opacity-90 dark:text-slate-950 md:inline-flex"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Gasto rápido</span>
              </button>
            ) : null}
            <div className="md:hidden">
              <ThemeToggle compact />
            </div>
            {onLockApp ? (
              <button
                type="button"
                onClick={onLockApp}
                className="flex h-9 items-center gap-1.5 rounded-lg border border-surface-border bg-canvas px-2.5 text-xs font-medium text-ink md:hidden"
                aria-label="Bloquear aplicación"
              >
                <Lock className="h-3.5 w-3.5 text-vault" />
                <span>PIN</span>
              </button>
            ) : null}
            {onSignOut ? (
              <button
                type="button"
                onClick={onSignOut}
                className="flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-danger hover:bg-danger/10 md:hidden"
                aria-label="Cerrar sesión"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:px-8">
          {children}
        </main>
      </div>

      <BottomNav onQuickExpenseClick={onQuickExpenseClick} />
    </div>
  );
}
