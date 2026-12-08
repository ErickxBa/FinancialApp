"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FileBarChart2,
  LayoutDashboard,
  Plus,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { cn } from "@shared/utils/cn";

interface BottomNavProps {
  onQuickExpenseClick?: () => void;
}

export function BottomNav({ onQuickExpenseClick }: BottomNavProps) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navegación móvil"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-surface-border bg-surface/95 backdrop-blur md:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-5 items-center px-2 py-2">
        <Link
          href="/"
          className={cn(
            "flex flex-col items-center gap-1 py-1 text-[11px] font-medium",
            pathname === "/" ? "text-brand" : "text-ink-muted"
          )}
        >
          <LayoutDashboard className="h-5 w-5" />
          <span>Resumen</span>
        </Link>

        <Link
          href="/accounts"
          className={cn(
            "flex flex-col items-center gap-1 py-1 text-[11px] font-medium",
            pathname === "/accounts"
              ? "text-brand"
              : "text-ink-muted hover:text-ink"
          )}
        >
          <Wallet className="h-5 w-5" />
          <span>Cuentas</span>
        </Link>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={onQuickExpenseClick}
            aria-label="Registrar gasto rápido"
            title="Registrar gasto rápido"
            className="-mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-brand text-white shadow-lg shadow-brand/30 transition-transform active:scale-95 dark:text-slate-950"
          >
            <Plus className="h-7 w-7 stroke-[2.5]" />
          </button>
        </div>

        <Link
          href="/investments"
          className={cn(
            "flex flex-col items-center gap-1 py-1 text-[11px] font-medium",
            pathname === "/investments"
              ? "text-brand"
              : "text-ink-muted hover:text-ink"
          )}
        >
          <TrendingUp className="h-5 w-5" />
          <span>Inversión</span>
        </Link>

        <Link
          href="/reports"
          className={cn(
            "flex flex-col items-center gap-1 py-1 text-[11px] font-medium",
            pathname === "/reports"
              ? "text-brand"
              : "text-ink-muted hover:text-ink"
          )}
        >
          <FileBarChart2 className="h-5 w-5" />
          <span>Reportes</span>
        </Link>
      </div>
    </nav>
  );
}
