"use client";

import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";
import { IconButton } from "./Button";
import { ScrollArea } from "./ScrollArea";

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  footer?: React.ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
  children: React.ReactNode;
  closeOnBackdrop?: boolean;
  className?: string;
}

const widthMap = {
  sm: "w-[min(420px,100%)]",
  md: "w-[min(560px,100%)]",
  lg: "w-[min(680px,100%)]",
  xl: "w-[min(920px,100%)]"
};

export function Modal({
  open,
  onClose,
  title,
  description,
  footer,
  size = "sm",
  children,
  closeOnBackdrop = true,
  className
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-scrim motion-safe:animate-backdrop-in"
        onClick={() => closeOnBackdrop && onClose()}
      />
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          "relative z-10 flex flex-col max-h-[min(88dvh,760px)] rounded-sheet border border-hairline-soft bg-canvas-soft ac-glass shadow-[var(--shadow-modal)] motion-safe:animate-card-in",
          widthMap[size],
          className
        )}
      >
        {(title || description) && (
          <div className="flex items-start justify-between gap-3 px-5 pt-[18px] pb-2.5 shrink-0">
            <div className="min-w-0">
              {title && (
                <h2 className="text-[16px] leading-[1.25] font-[652] text-ink truncate">{title}</h2>
              )}
              {description && (
                <p className="mt-1 text-[13px] text-text-muted leading-[1.45]">{description}</p>
              )}
            </div>
            <IconButton aria-label="Close" size="sm" onClick={onClose} className="-mr-1 -mt-0.5">
              <X className="size-4" />
            </IconButton>
          </div>
        )}
        <ScrollArea className="flex-1 min-h-0" viewportClassName="px-5 py-2.5">
          {children}
        </ScrollArea>
        {footer && (
          <div className="flex items-center justify-end gap-2 px-5 pt-2.5 pb-4 shrink-0 border-t border-hairline-soft">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
