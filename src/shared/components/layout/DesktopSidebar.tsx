"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  FileBarChart2,
  HandCoins,
  LayoutDashboard,
  Lock,
  LogOut,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { cn } from "@/shared/utils/cn";
import { ThemeToggle } from "@/shared/components/layout/ThemeToggle";

interface DesktopSidebarProps {
  onLockApp?: () => void;
  onSignOut?: () => void;
  userEmail?: string | null;
}

const NAV_ITEMS = [
  { href: "/", label: "Resumen", icon: LayoutDashboard, badge: null },
  { href: "/#cuentas", label: "Cuentas", icon: Wallet, badge: "HU-02" },
  { href: "/#inversiones", label: "Inversiones", icon: TrendingUp, badge: "HU-04" },
  { href: "/#prestamos", label: "Préstamos", icon: HandCoins, badge: "HU-05" },
  { href: "/#reportes", label: "Reportes", icon: FileBarChart2, badge: "HU-07" },
] as const;

export function DesktopSidebar({
  onLockApp,
  onSignOut,
  userEmail,
}: DesktopSidebarProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={cn(
        "hidden md:flex flex-col justify-between border-r border-surface-border bg-surface transition-all duration-200",
        collapsed ? "w-20" : "w-64"
      )}
    >
      <div className="flex flex-col gap-6 p-4">
        <div className="flex items-center justify-between gap-2">
          {!collapsed ? (
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand/15 text-brand font-bold">
                F
              </div>
              <div>
                <p className="text-sm font-bold tracking-tight text-ink">
                  FinancialApp
                </p>
                <p className="text-[11px] text-ink-muted">Patrimonio personal</p>
              </div>
            </div>
          ) : (
            <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl bg-brand/15 text-brand font-bold">
              F
            </div>
          )}

          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            className="rounded-lg p-1.5 text-ink-muted hover:bg-canvas hover:text-ink"
            aria-label={collapsed ? "Expandir barra lateral" : "Colapsar barra lateral"}
            title={collapsed ? "Expandir barra lateral" : "Colapsar barra lateral"}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex flex-col gap-1.5" aria-label="Navegación principal">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-brand/12 text-brand"
                    : "text-ink-muted hover:bg-canvas hover:text-ink"
                )}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed ? <span>{item.label}</span> : null}
                </span>
                {!collapsed && item.badge ? (
                  <span className="rounded-md bg-canvas px-1.5 py-0.5 text-[10px] font-semibold text-ink-muted">
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="flex flex-col gap-2 border-t border-surface-border p-4">
        {!collapsed && userEmail ? (
          <p className="truncate px-1 text-xs text-ink-muted" title={userEmail}>
            {userEmail}
          </p>
        ) : null}

        <div className={cn("flex items-center gap-2", collapsed && "flex-col")}>
          <ThemeToggle compact={collapsed} />
          {onLockApp ? (
            <button
              type="button"
              onClick={onLockApp}
              className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-surface-border bg-canvas px-2.5 text-xs font-medium text-ink hover:border-brand/50"
              aria-label="Bloquear con PIN"
              title="Bloquear con PIN"
            >
              <Lock className="h-3.5 w-3.5 text-vault" />
              {!collapsed ? <span>Bloquear</span> : null}
            </button>
          ) : null}
        </div>

        {onSignOut ? (
          <button
            type="button"
            onClick={onSignOut}
            className="flex h-9 w-full items-center justify-center gap-2 rounded-lg text-xs font-medium text-danger hover:bg-danger/10"
            aria-label="Cerrar sesión"
          >
            <LogOut className="h-3.5 w-3.5" />
            {!collapsed ? <span>Cerrar sesión</span> : null}
          </button>
        ) : null}
      </div>
    </aside>
  );
}
