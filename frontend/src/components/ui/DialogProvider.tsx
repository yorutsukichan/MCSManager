"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import { Check, AlertCircle, Info, X } from "lucide-react";
import { Modal } from "./Modal";
import { Button } from "./Button";
import { Input } from "./Input";
import { cn } from "@/lib/cn";

export interface ConfirmOptions {
  title: string;
  description?: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
}

export interface PromptOptions {
  title: string;
  description?: string;
  placeholder?: string;
  defaultValue?: string;
  confirmText?: string;
  cancelText?: string;
}

export interface ToastItem {
  id: string;
  type: "info" | "success" | "error";
  message: string;
}

interface DialogContextValue {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  prompt: (options: PromptOptions) => Promise<string | null>;
  toast: {
    info: (message: string) => void;
    success: (message: string) => void;
    error: (message: string) => void;
  };
}

const DialogContext = createContext<DialogContextValue | null>(null);

export function DialogProvider({ children }: { children: React.ReactNode }) {
  const [confirmState, setConfirmState] = useState<{
    options: ConfirmOptions;
    resolve: (v: boolean) => void;
  } | null>(null);

  const [promptState, setPromptState] = useState<{
    options: PromptOptions;
    value: string;
    resolve: (v: string | null) => void;
  } | null>(null);

  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = useCallback((type: ToastItem["type"], message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3600);
  }, []);

  const confirm = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setConfirmState({ options, resolve });
    });
  }, []);

  const prompt = useCallback((options: PromptOptions) => {
    return new Promise<string | null>((resolve) => {
      setPromptState({ options, value: options.defaultValue ?? "", resolve });
    });
  }, []);

  const closeConfirm = (result: boolean) => {
    confirmState?.resolve(result);
    setConfirmState(null);
  };

  const closePrompt = (result: string | null) => {
    promptState?.resolve(result);
    setPromptState(null);
  };

  return (
    <DialogContext.Provider
      value={{
        confirm,
        prompt,
        toast: {
          info: (m) => pushToast("info", m),
          success: (m) => pushToast("success", m),
          error: (m) => pushToast("error", m)
        }
      }}
    >
      {children}

      <Modal
        open={Boolean(confirmState)}
        onClose={() => closeConfirm(false)}
        title={confirmState?.options.title}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => closeConfirm(false)}>
              {confirmState?.options.cancelText || "Cancel"}
            </Button>
            <Button
              variant={confirmState?.options.danger ? "danger" : "primary"}
              onClick={() => closeConfirm(true)}
            >
              {confirmState?.options.confirmText || "Confirm"}
            </Button>
          </>
        }
      >
        {confirmState?.options.description && (
          <p className="text-[13.5px] text-ink-soft leading-[1.55]">
            {confirmState.options.description}
          </p>
        )}
      </Modal>

      <Modal
        open={Boolean(promptState)}
        onClose={() => closePrompt(null)}
        title={promptState?.options.title}
        description={promptState?.options.description}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => closePrompt(null)}>
              {promptState?.options.cancelText || "Cancel"}
            </Button>
            <Button
              variant="primary"
              onClick={() => closePrompt(promptState?.value ?? "")}
            >
              {promptState?.options.confirmText || "Confirm"}
            </Button>
          </>
        }
      >
        {promptState && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              closePrompt(promptState.value);
            }}
          >
            <Input
              autoFocus
              value={promptState.value}
              placeholder={promptState.options.placeholder}
              onChange={(e) =>
                setPromptState((prev) => (prev ? { ...prev, value: e.target.value } : null))
              }
            />
          </form>
        )}
      </Modal>

      {toasts.length > 0 && (
        <div className="fixed bottom-4 right-4 z-[70] flex flex-col gap-2 max-w-[min(360px,calc(100vw-32px))] pointer-events-none">
          {toasts.map((item) => (
            <div
              key={item.id}
              className={cn(
                "pointer-events-auto flex items-center gap-2.5 rounded-sheet border border-hairline bg-canvas-soft ac-glass px-3.5 py-2.5 text-[13px] text-ink shadow-[var(--shadow-toast)] motion-safe:animate-row-in"
              )}
            >
              {item.type === "error" ? (
                <AlertCircle className="size-4 text-danger shrink-0" />
              ) : item.type === "success" ? (
                <Check className="size-4 text-ink shrink-0" />
              ) : (
                <Info className="size-4 text-text-muted shrink-0" />
              )}
              <span className="flex-1 min-w-0 break-words leading-[1.4]">{item.message}</span>
              <button
                type="button"
                aria-label="Dismiss"
                onClick={() => setToasts((prev) => prev.filter((t) => t.id !== item.id))}
                className="text-text-muted hover:text-ink cursor-pointer"
              >
                <X className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </DialogContext.Provider>
  );
}

export function useDialog() {
  const ctx = useContext(DialogContext);
  if (!ctx) throw new Error("useDialog must be used inside DialogProvider");
  return ctx;
}
