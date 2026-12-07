"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, Globe } from "lucide-react";
import { Button, Field, Input, Select, Spinner } from "@/components/ui";
import { useDialog } from "@/components/ui/DialogProvider";
import { authApi } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useAppearance } from "@/lib/appearance";
import { SUPPORTED_LANGUAGES, useI18n } from "@/lib/i18n";
import { ROUTES } from "@/lib/routes";
import { ROLE } from "@/types";

export default function LoginPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();
  const { config } = useAppearance();
  const { t, locale, setLocale } = useI18n();
  const { toast } = useDialog();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [need2FA, setNeed2FA] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loginNotice, setLoginNotice] = useState("");
  const [sso, setSso] = useState<{
    enabled: boolean;
    onlyMode?: boolean;
    autoRedirect?: boolean;
    providerName?: string;
  } | null>(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [info, ssoCfg] = await Promise.all([
          authApi.loginInfo().catch(() => null),
          authApi.ssoConfig().catch(() => null)
        ]);
        if (!active) return;
        if (info?.loginInfo) setLoginNotice(info.loginInfo);
        if (ssoCfg) {
          setSso(ssoCfg);
          if (ssoCfg.enabled && ssoCfg.autoRedirect && typeof window !== "undefined") {
            const params = new URLSearchParams(window.location.search);
            if (!params.get("noAutoSso")) {
              window.location.href = "/api/auth/sso/authorize";
              return;
            }
          }
        }
      } finally {
        if (active) setInitializing(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) return;
    setSubmitting(true);
    try {
      const res = await authApi.login({
        username: username.trim(),
        password,
        ...(need2FA && code.trim() ? { code: code.trim() } : {})
      });
      if (res === "NEED_2FA") {
        setNeed2FA(true);
        setSubmitting(false);
        return;
      }
      const u = await refreshUser();
      if (u) {
        router.replace(u.permission >= ROLE.ADMIN ? ROUTES.INSTANCES : ROUTES.MY_INSTANCES);
      }
    } catch (err: any) {
      toast.error(err.message || "Sign in failed");
    } finally {
      setSubmitting(false);
    }
  };

  if (initializing) {
    return (
      <div className="flex h-dvh w-screen items-center justify-center bg-canvas ac-glass-gap">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh w-screen flex-col items-center justify-center bg-canvas ac-glass-gap p-4">
      <div className="w-[min(400px,100%)] rounded-sheet border border-hairline-soft bg-canvas-soft ac-glass p-6 motion-safe:animate-card-in">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2.5">
            <div className="flex size-10 items-center justify-center rounded-[30%] bg-primary text-on-primary font-[652] text-[15px] overflow-hidden">
              {config.logoImage ? (
                <img src={config.logoImage} alt="Logo" className="size-full object-cover" />
              ) : (
                "M"
              )}
            </div>
            <div>
              <h1 className="text-[22px] leading-[1.15] font-[652] tracking-[-0.02em] text-ink">
                {config.pageTitle || "MCSManager"}
              </h1>
              <p className="text-[12px] text-text-muted">
                {t("TXT_CODE_24873a8a") || "Sign in to your account"}
              </p>
            </div>
          </div>
        </div>

        {loginNotice && (
          <div className="mb-4 rounded-card bg-block-soft px-3 py-2 text-[12.5px] text-ink-soft leading-[1.45]">
            {loginNotice}
          </div>
        )}

        {!sso?.onlyMode && (
          <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
            <Field label={t("TXT_CODE_eb9fcdad") || "Username"} htmlFor="login-username">
              <Input
                id="login-username"
                autoComplete="username"
                autoFocus
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={t("TXT_CODE_eb9fcdad") || "Username"}
              />
            </Field>

            <Field label={t("TXT_CODE_551b0348") || "Password"} htmlFor="login-password">
              <Input
                id="login-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t("TXT_CODE_551b0348") || "Password"}
              />
            </Field>

            {need2FA && (
              <Field label="2FA Verification Code" htmlFor="login-2fa">
                <Input
                  id="login-2fa"
                  mono
                  autoFocus
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="000000"
                  className="tracking-[0.3em] text-center"
                />
              </Field>
            )}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={submitting}
              className="mt-1 w-full"
            >
              {t("TXT_CODE_d2c1a316")}
            </Button>
          </form>
        )}

        {sso?.enabled && (
          <div className="mt-4">
            {!sso.onlyMode && <div className="my-3 h-px bg-hairline-soft" />}
            <Button
              variant={sso.onlyMode ? "primary" : "outline"}
              size="lg"
              className="w-full"
              onClick={() => {
                window.location.href = "/api/auth/sso/authorize";
              }}
            >
              <ShieldCheck className="size-4" />
              {sso.providerName ? `Continue with ${sso.providerName}` : "Sign in with SSO"}
            </Button>
          </div>
        )}

        <div className="mt-6 flex items-center justify-between pt-4 border-t border-hairline-soft">
          <span className="inline-flex items-center gap-1.5 text-[12px] text-text-muted">
            <Globe className="size-3.5" />
            {t("TXT_CODE_1e0b63b6") || "Language"}
          </span>
          <Select
            className="w-auto min-w-[132px] text-[12.5px]"
            value={locale}
            onChange={(e) => void setLocale(e.target.value)}
          >
            {SUPPORTED_LANGUAGES.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </Select>
        </div>
      </div>
    </div>
  );
}
