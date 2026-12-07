"use client";

import React, { useMemo, useState } from "react";
import { cn } from "@/lib/cn";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "danger" | "outline";
}

export function Badge({ variant = "default", className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-control px-2 py-[2px] text-[11.5px] font-semibold leading-[1.33] whitespace-nowrap",
        variant === "danger"
          ? "bg-danger/12 text-danger"
          : variant === "outline"
            ? "border border-hairline text-text-muted"
            : "bg-ink/8 text-ink",
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export type PresenceStatus = "online" | "idle" | "dnd" | "offline";

const presenceColorMap: Record<PresenceStatus, string> = {
  online: "bg-presence-online",
  idle: "bg-presence-idle",
  dnd: "bg-presence-dnd",
  offline: "bg-presence-offline"
};

/** DESIGN.md §2.4 & §11.8: 6px dot before a 12px muted status label (5px gap). */
export function Presence({
  status,
  label,
  className
}: {
  status: PresenceStatus;
  label: React.ReactNode;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-[5px] whitespace-nowrap", className)}>
      <span
        aria-hidden="true"
        className={cn("size-[6px] rounded-pill shrink-0", presenceColorMap[status])}
      />
      <span className="text-[12px] leading-[1.33] text-text-muted">{label}</span>
    </span>
  );
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** DESIGN.md §2.5 & §11.8: Circular avatar with 5x5 mirrored identicon fallback. */
export function Avatar({
  name,
  src,
  size = 32,
  className
}: {
  name: string;
  src?: string;
  size?: number;
  className?: string;
}) {
  const [broken, setBroken] = useState(false);

  const identicon = useMemo(() => {
    const hash = hashString(name || "user");
    const hue = hash % 360;
    const cells: boolean[][] = [];
    for (let y = 0; y < 5; y++) {
      const row: boolean[] = [];
      for (let x = 0; x < 3; x++) {
        row.push(((hash >> (y * 3 + x)) & 1) === 1);
      }
      cells.push([row[0], row[1], row[2], row[1], row[0]]);
    }
    return {
      bg: `hsl(${hue} 30% 17%)`,
      fg: `hsl(${hue} 52% 58%)`,
      cells
    };
  }, [name]);

  if (src && !broken) {
    return (
      <img
        src={src}
        alt={name}
        width={size}
        height={size}
        onError={() => setBroken(true)}
        style={{ width: size, height: size }}
        className={cn("rounded-pill object-cover shrink-0 bg-ink", className)}
      />
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 7 7"
      aria-label={name}
      style={{ width: size, height: size }}
      className={cn("rounded-pill shrink-0", className)}
    >
      <rect width="7" height="7" fill={identicon.bg} />
      {identicon.cells.map((row, y) =>
        row.map((on, x) =>
          on ? <rect key={`${x}-${y}`} x={x + 1} y={y + 1} width="1" height="1" fill={identicon.fg} /> : null
        )
      )}
    </svg>
  );
}
