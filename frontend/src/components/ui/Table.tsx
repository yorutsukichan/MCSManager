"use client";

import React from "react";
import { cn } from "@/lib/cn";

export function DataTable({
  children,
  className
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("w-full overflow-x-auto rounded-card border border-hairline-soft bg-canvas-soft ac-glass", className)}>
      <table className="w-full border-collapse text-left text-[13px]">{children}</table>
    </div>
  );
}

export function TableHead({ children }: { children: React.ReactNode }) {
  return (
    <thead className="border-b border-hairline text-[12px] text-text-muted font-semibold">
      {children}
    </thead>
  );
}

export function TableRow({
  children,
  selected,
  onClick,
  className
}: {
  children: React.ReactNode;
  selected?: boolean;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <tr
      onClick={onClick}
      className={cn(
        "border-b border-hairline-soft last:border-b-0 transition-colors",
        selected ? "bg-ink/7" : "hover:bg-ink/4",
        onClick && "cursor-pointer",
        className
      )}
    >
      {children}
    </tr>
  );
}

export function Th({
  children,
  className,
  ...props
}: React.ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th className={cn("px-3 py-2.5 font-semibold whitespace-nowrap", className)} {...props}>
      {children}
    </th>
  );
}

export function Td({
  children,
  className,
  ...props
}: React.TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td className={cn("px-3 py-2.5 align-middle text-ink", className)} {...props}>
      {children}
    </td>
  );
}
