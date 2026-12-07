import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/shared/utils/cn";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function Card({ className, children, ...props }: CardProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-surface-border bg-surface p-5 shadow-sm transition-colors",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
