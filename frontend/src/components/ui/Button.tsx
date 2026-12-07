"use client";

import React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

export type ButtonVariant = "soft" | "primary" | "outline" | "danger" | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

const variantStyles: Record<ButtonVariant, string> = {
  soft: "bg-canvas-soft text-ink hover:bg-field ac-glass",
  primary: "bg-primary text-on-primary hover:opacity-90",
  outline: "bg-transparent border border-hairline text-ink hover:border-ink",
  danger: "bg-transparent border border-danger text-danger hover:bg-danger/10",
  ghost: "bg-transparent text-text-muted hover:bg-ink/5 hover:text-ink"
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "text-[12.5px] px-2 py-[4px] min-h-[28px] gap-1.5",
  md: "text-[13px] px-[11px] py-[6px] min-h-[34px] gap-1.5",
  lg: "text-[15px] px-4 py-2.5 min-h-[44px] gap-2"
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "soft", size = "md", loading = false, disabled, className, children, type = "button", ...props },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center rounded-control font-semibold whitespace-nowrap select-none cursor-pointer transition-colors disabled:opacity-45 disabled:cursor-not-allowed",
        variantStyles[variant],
        sizeStyles[size],
        className
      )}
      {...props}
    >
      {loading && <Loader2 className="size-3.5 animate-spin shrink-0" />}
      {children}
    </button>
  );
});

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  "aria-label": string;
  size?: "sm" | "md" | "lg";
  variant?: "ghost" | "soft" | "outline" | "primary" | "danger";
  active?: boolean;
}

const iconSizeStyles = {
  sm: "size-7",
  md: "size-8 max-sm:size-9",
  lg: "size-9"
};

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { size = "md", variant = "ghost", active = false, className, type = "button", children, ...props },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        "inline-flex items-center justify-center rounded-control shrink-0 cursor-pointer transition-colors disabled:opacity-45 disabled:cursor-not-allowed",
        iconSizeStyles[size],
        active
          ? "bg-ink/8 text-ink"
          : variant === "ghost"
            ? "text-text-muted hover:bg-ink/5 hover:text-ink"
            : variantStyles[variant],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
});
