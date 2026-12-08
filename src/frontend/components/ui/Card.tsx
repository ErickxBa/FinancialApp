import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@shared/utils/cn";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function Card({ className, children, ...props }: CardProps) {
  return (
    <div className={cn("app-card", className)} {...props}>
      {children}
    </div>
  );
}
