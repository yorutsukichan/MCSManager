"use client";

import React from "react";
import { cn } from "@/lib/cn";

export interface TabItem {
  key: string;
  label: React.ReactNode;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
}

export function Tabs({
  items,
  activeKey,
  onChange,
  className
}: {
  items: TabItem[];
  activeKey: string;
  onChange: (key: string) => void;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={cn("inline-flex items-center gap-1 flex-wrap", className)}
    >
      {items.map((item) => {
        const active = item.key === activeKey;
        return (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.key)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-control px-3 py-1.5 text-[13px] font-semibold whitespace-nowrap cursor-pointer transition-colors",
              active
                ? "bg-ink/8 text-ink"
                : "text-text-muted hover:bg-ink/5 hover:text-ink"
            )}
          >
            {item.icon && <span className="shrink-0">{item.icon}</span>}
            <span>{item.label}</span>
            {item.badge !== undefined && (
              <span className="rounded-pill bg-ink/8 px-1.5 py-px text-[11px] font-semibold text-ink">
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
