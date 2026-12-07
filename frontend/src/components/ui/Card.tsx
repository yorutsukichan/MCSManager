"use client";

import React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  surface?: "panel" | "block" | "canvas";
  padding?: "none" | "sm" | "md";
}

/** DESIGN.md §5 & §6: Shadow-free, 10px/14px rounded hairline container. */
export function Card({
  surface = "panel",
  padding = "md",
  className,
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "rounded-card border border-hairline-soft",
        surface === "panel"
          ? "bg-canvas-soft ac-glass"
          : surface === "block"
            ? "bg-block-soft ac-glass"
            : "bg-canvas",
        padding === "md" ? "p-4" : padding === "sm" ? "p-3" : "",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  description,
  actions,
  className
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center justify-between gap-3 mb-3", className)}>
      <div className="min-w-0">
        <h3 className="text-[14px] font-semibold text-ink leading-[1.35] truncate">{title}</h3>
        {description && (
          <p className="text-[12px] text-text-muted leading-[1.33] mt-0.5">{description}</p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  className
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center py-12 px-4 gap-2",
        className
      )}
    >
      <p className="text-[14px] font-semibold text-ink">{title}</p>
      {description && (
        <p className="text-[13px] text-text-muted max-w-[380px] leading-[1.5]">{description}</p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn("size-5 animate-spin text-text-muted", className)} />;
}
