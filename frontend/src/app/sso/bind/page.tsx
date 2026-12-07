"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Field, Input, Spinner } from "@/components/ui";
import { useDialog } from "@/components/ui/DialogProvider";
import { authApi } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { ROUTES } from "@/lib/routes";
import { ROLE } from "@/types";

export default function SsoBindPage() {
  const router = useRouter();
  const { user, refreshUser } = useAuth();
  const { toast } = useDialog();

  const [pending, setPending] = useState<boolean | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    authApi
      .ssoBindStatus()
      .then((res) => setPending(Boolean(res?.pending)))
      .catch(() => setPending(false));
  }, []);

  const handleBindCurrent = async () => {
    setSubmitting(true);
    try {
      await authApi.ssoBindCurrent();
      const u = await refreshUser(true);
      toast.success("SSO account linked");
      router.replace(u && u.permission >= ROLE.ADMIN ? ROUTES.INSTANCES : ROUTES.MY_INSTANCES);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleBindLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await authApi.ssoBind({
        username: username.trim(),
        password,
        ...(code.trim() ? { code: code.trim() } : {})
      });
      const u = await refreshUser(true);
      toast.success("SSO account linked");
      router.replace(u && u.permission >= ROLE.ADMIN ? ROUTES.INSTANCES : ROUTES.MY_INSTANCES);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (pending === null) {
    return (
      <div className="flex h-dvh w-screen items-center justify-center bg-canvas">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh w-screen items-center justify-center bg-canvas ac-glass-gap p-4">
      <div className="w-[min(420px,100%)] rounded-sheet border border-hairline-soft bg-canvas-soft ac-glass p-6 motion-safe:animate-card-in">
        <h1 className="text-[24px] font-[652] leading-[1.2] text-ink">Link SSO Account</h1>
        <p className="mt-1.5 text-[13.5px] text-text-muted">
          {pending
            ? "Sign in with your existing panel account to bind your SSO identity."
            : "No pending SSO binding session was found."}
        </p>

        {!pending ? (
          <Button variant="primary" className="mt-5 w-full" onClick={() => router.replace(ROUTES.LOGIN)}>
            Back to Sign In
          </Button>
        ) : user ? (
          <div className="mt-5 flex flex-col gap-3">
            <div className="rounded-card bg-field p-3 text-[13px] text-ink">
              Signed in as <span className="font-semibold">{user.userName}</span>
            </div>
            <Button variant="primary" size="lg" loading={submitting} onClick={handleBindCurrent}>
              Bind to Current Account
            </Button>
          </div>
        ) : (
          <form onSubmit={handleBindLogin} className="mt-5 flex flex-col gap-3.5">
            <Field label="Username">
              <Input value={username} onChange={(e) => setUsername(e.target.value)} autoFocus />
            </Field>
            <Field label="Password">
              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </Field>
            <Field label="2FA Code (if enabled)">
              <Input mono value={code} onChange={(e) => setCode(e.target.value)} placeholder="Optional" />
            </Field>
            <Button type="submit" variant="primary" size="lg" loading={submitting}>
              Bind Account
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
