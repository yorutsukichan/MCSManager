"use client";

import React from "react";
import { cn } from "@/lib/cn";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  mono?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, mono = false, ...props },
  ref
) {
  return (
    <input
      ref={ref}
      className={cn(
        "w-full min-h-[36px] px-3 py-1.5 rounded-card bg-field text-ink text-[13.5px] leading-[1.45] placeholder:text-text-muted transition-colors hover:bg-field-strong focus-visible:bg-field-strong disabled:opacity-45 disabled:cursor-not-allowed ac-glass",
        mono && "font-mono text-[13px]",
        className
      )}
      {...props}
    />
  );
});

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  mono?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className, mono = false, ...props },
  ref
) {
  return (
    <textarea
      ref={ref}
      className={cn(
        "w-full px-3 py-2 rounded-card bg-field text-ink text-[13.5px] leading-[1.5] placeholder:text-text-muted transition-colors hover:bg-field-strong focus-visible:bg-field-strong disabled:opacity-45 disabled:cursor-not-allowed resize-y ac-glass",
        mono && "font-mono text-[12.5px]",
        className
      )}
      {...props}
    />
  );
});

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { className, children, ...props },
  ref
) {
  return (
    <select ref={ref} className={cn("ac-select ac-glass w-full", className)} {...props}>
      {children}
    </select>
  );
});

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  label?: React.ReactNode;
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { className, label, id, ...props },
  ref
) {
  const control = (
    <input
      ref={ref}
      id={id}
      type="checkbox"
      className={cn("ac-checkbox", className)}
      {...props}
    />
  );
  if (!label) return control;
  return (
    <label
      htmlFor={id}
      className="inline-flex items-center gap-2 text-[13.5px] text-ink cursor-pointer select-none"
    >
      {control}
      <span>{label}</span>
    </label>
  );
});

export interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  label?: React.ReactNode;
  className?: string;
}

export function Switch({ checked, onChange, disabled, label, className }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => !disabled && onChange(!checked)}
      className={cn(
        "inline-flex items-center gap-2.5 cursor-pointer select-none disabled:opacity-45 disabled:cursor-not-allowed",
        className
      )}
    >
      <span
        className={cn(
          "relative inline-flex h-[22px] w-[38px] shrink-0 items-center rounded-pill transition-colors",
          checked ? "bg-primary" : "bg-field-strong border border-hairline"
        )}
      >
        <span
          className={cn(
            "inline-block size-4 rounded-pill transition-transform",
            checked
              ? "translate-x-[19px] bg-on-primary"
              : "translate-x-[2px] bg-ink/70"
          )}
        />
      </span>
      {label && <span className="text-[13.5px] text-ink">{label}</span>}
    </button>
  );
}

export interface FieldProps {
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  htmlFor?: string;
  children: React.ReactNode;
  className?: string;
}

export function Field({ label, hint, error, htmlFor, children, className }: FieldProps) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {label && (
        <label htmlFor={htmlFor} className="text-[13px] font-semibold text-ink">
          {label}
        </label>
      )}
      {children}
      {error ? (
        <p className="text-[12px] text-danger leading-[1.33]">{error}</p>
      ) : hint ? (
        <p className="text-[12px] text-text-muted leading-[1.33]">{hint}</p>
      ) : null}
    </div>
  );
}
