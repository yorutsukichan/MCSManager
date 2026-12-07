"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Field, Input, Select } from "@/components/ui";
import { useDialog } from "@/components/ui/DialogProvider";
import { authApi } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { SUPPORTED_LANGUAGES, useI18n } from "@/lib/i18n";
import { ROUTES } from "@/lib/routes";

export default function InstallPage() {
  const router = useRouter();
  const { refreshStatus, refreshUser } = useAuth();
  const { t, locale, setLocale } = useI18n();
  const { toast } = useDialog();

  const [step, setStep] = useState<1 | 2>(1);
  const [username, setUsername] = useState("root");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleLanguageNext = async () => {
    setSubmitting(true);
    try {
      await authApi.installSettings({ language: locale });
      setStep(2);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || password.length < 6) {
      toast.error("Username is required and password must be at least 6 characters.");
      return;
    }
    setSubmitting(true);
    try {
      await authApi.install({ username: username.trim(), password });
      await refreshStatus();
      await refreshUser();
      toast.success("Installation complete");
      router.replace(ROUTES.LOGIN);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-dvh w-screen items-center justify-center bg-canvas ac-glass-gap p-4">
      <div className="w-[min(440px,100%)] rounded-sheet border border-hairline-soft bg-canvas-soft ac-glass p-6 motion-safe:animate-card-in">
        <div className="mb-6">
          <div className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-text-muted">
            Step {step} of 2
          </div>
          <h1 className="mt-1 text-[28px] leading-[1.13] font-[652] tracking-[-0.02em] text-ink">
            {step === 1
              ? t("TXT_CODE_82d650be") || "Welcome to MCSManager"
              : "Create Administrator"}
          </h1>
          <p className="mt-1.5 text-[13.5px] text-text-muted">
            {step === 1
              ? "Choose your preferred display language for the panel."
              : "Set up the root administrator credentials for this panel."}
          </p>
        </div>

        {step === 1 ? (
          <div className="flex flex-col gap-4">
            <Field label={t("TXT_CODE_1e0b63b6") || "Language"}>
              <Select value={locale} onChange={(e) => void setLocale(e.target.value)}>
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.value} value={l.value}>
                    {l.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Button variant="primary" size="lg" loading={submitting} onClick={handleLanguageNext}>
              Continue
            </Button>
          </div>
        ) : (
          <form onSubmit={handleCreateAdmin} className="flex flex-col gap-3.5">
            <Field label={t("TXT_CODE_eb9fcdad") || "Username"}>
              <Input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
              />
            </Field>
            <Field label={t("TXT_CODE_551b0348") || "Password"} hint="At least 6 characters">
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                autoFocus
              />
            </Field>
            <div className="mt-2 flex gap-2">
              <Button variant="outline" size="lg" onClick={() => setStep(1)}>
                Back
              </Button>
              <Button type="submit" variant="primary" size="lg" loading={submitting} className="flex-1">
                Complete Setup
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
