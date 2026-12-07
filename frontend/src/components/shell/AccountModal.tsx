"use client";

import React, { useState } from "react";
import { Copy, KeyRound, Shield, LogOut, Unlink } from "lucide-react";
import { Modal, Button, Input, Field, Tabs, Badge, Select } from "@/components/ui";
import { useDialog } from "@/components/ui/DialogProvider";
import { useAuth } from "@/lib/auth";
import { useI18n, SUPPORTED_LANGUAGES } from "@/lib/i18n";
import { useAppearance, type ThemeMode } from "@/lib/appearance";
import { authApi, userApi } from "@/lib/api";

export function AccountModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, refreshUser, logout } = useAuth();
  const { t, locale, setLocale } = useI18n();
  const { themeMode, setThemeMode } = useAppearance();
  const { toast, confirm } = useDialog();

  const [tab, setTab] = useState("profile");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  const [qrUrl, setQrUrl] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [loading2fa, setLoading2fa] = useState(false);

  const [loadingKey, setLoadingKey] = useState(false);

  if (!user) return null;

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    setSavingPw(true);
    try {
      await userApi.updatePassword({ passWord: newPassword });
      toast.success(t("TXT_CODE_d28c05df") || "Password updated");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSavingPw(false);
    }
  };

  const handleBind2FA = async () => {
    setLoading2fa(true);
    try {
      const qr = await userApi.bind2FA();
      setQrUrl(qr);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading2fa(false);
    }
  };

  const handleConfirm2FA = async (enable: boolean) => {
    setLoading2fa(true);
    try {
      await userApi.confirm2FA({ TOTPCode: totpCode, enable });
      await refreshUser(true);
      setQrUrl("");
      setTotpCode("");
      toast.success(enable ? "2FA enabled" : "2FA disabled");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading2fa(false);
    }
  };

  const handleToggleApiKey = async (enable: boolean) => {
    setLoadingKey(true);
    try {
      await userApi.setApiKey(enable);
      await refreshUser(true);
      toast.success(enable ? "API key generated" : "API key revoked");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoadingKey(false);
    }
  };

  const handleUnbindSso = async () => {
    const ok = await confirm({
      title: "Unbind SSO",
      description: "Disconnect SSO from your account?",
      danger: true
    });
    if (!ok) return;
    try {
      await authApi.ssoUnbind();
      await refreshUser(true);
      toast.success("SSO unbound");
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={user.userName}
      description={user.uuid}
      size="md"
      footer={
        <div className="flex w-full items-center justify-between">
          <Button
            variant="danger"
            size="sm"
            onClick={async () => {
              onClose();
              await logout();
            }}
          >
            <LogOut className="size-3.5" />
            {t("TXT_CODE_2c69ab15") || "Sign out"}
          </Button>
          <Button variant="outline" size="sm" onClick={onClose}>
            {t("TXT_CODE_a7e9d4e")}
          </Button>
        </div>
      }
    >
      <Tabs
        className="mb-4"
        activeKey={tab}
        onChange={setTab}
        items={[
          { key: "profile", label: t("TXT_CODE_8c3164c9") || "Account" },
          { key: "security", label: t("TXT_CODE_9c3ca8f") },
          { key: "apikey", label: "API Key" }
        ]}
      />

      {tab === "profile" && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3 rounded-card bg-field p-3 text-[13px]">
            <div>
              <div className="text-[11.5px] text-text-muted">Role</div>
              <div className="mt-0.5 font-semibold text-ink">
                <Badge>{user.permission >= 10 ? "Administrator" : "User"}</Badge>
              </div>
            </div>
            <div>
              <div className="text-[11.5px] text-text-muted">Last login</div>
              <div className="mt-0.5 text-ink">{user.loginTime || "—"}</div>
            </div>
          </div>

          <Field label={t("TXT_CODE_1e0b63b6") || "Language"}>
            <Select value={locale} onChange={(e) => void setLocale(e.target.value)}>
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.value} value={lang.value}>
                  {lang.label}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Theme">
            <Select
              value={themeMode}
              onChange={(e) => setThemeMode(e.target.value as ThemeMode)}
            >
              <option value="auto">System</option>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </Select>
          </Field>

          {user.ssoBound && (
            <div className="flex items-center justify-between rounded-card border border-hairline-soft bg-field px-3 py-2.5">
              <div>
                <div className="text-[13px] font-semibold text-ink">SSO Connected</div>
                <div className="text-[12px] text-text-muted font-mono">{user.ssoSub}</div>
              </div>
              <Button variant="danger" size="sm" onClick={handleUnbindSso}>
                <Unlink className="size-3.5" />
                Unbind
              </Button>
            </div>
          )}
        </div>
      )}

      {tab === "security" && (
        <div className="flex flex-col gap-5">
          <form onSubmit={handleUpdatePassword} className="flex flex-col gap-3">
            <h4 className="text-[13.5px] font-semibold text-ink">Change Password</h4>
            <Field label="New Password">
              <Input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min. 6 characters"
              />
            </Field>
            <Field label="Confirm Password">
              <Input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat new password"
              />
            </Field>
            <div>
              <Button type="submit" variant="primary" size="sm" loading={savingPw}>
                Update Password
              </Button>
            </div>
          </form>

          <div className="h-px bg-hairline-soft" />

          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-[13.5px] font-semibold text-ink flex items-center gap-1.5">
                  <Shield className="size-4" />
                  Two-Factor Authentication (2FA)
                </h4>
                <p className="text-[12px] text-text-muted">
                  {user.open2FA ? "2FA is currently active on your account." : "Protect your account with TOTP."}
                </p>
              </div>
              {!user.open2FA ? (
                <Button variant="outline" size="sm" loading={loading2fa} onClick={handleBind2FA}>
                  Setup 2FA
                </Button>
              ) : (
                <Button
                  variant="danger"
                  size="sm"
                  loading={loading2fa}
                  onClick={() => handleConfirm2FA(false)}
                >
                  Disable 2FA
                </Button>
              )}
            </div>

            {qrUrl && (
              <div className="flex flex-col gap-3 rounded-card bg-field p-3">
                <img
                  src={qrUrl}
                  alt="2FA QR Code"
                  className="size-40 rounded-card bg-white p-2 self-center"
                />
                <div className="flex gap-2">
                  <Input
                    mono
                    value={totpCode}
                    onChange={(e) => setTotpCode(e.target.value)}
                    placeholder="000000"
                    className="tracking-[0.3em] text-center"
                  />
                  <Button variant="primary" loading={loading2fa} onClick={() => handleConfirm2FA(true)}>
                    Verify
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "apikey" && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2 text-[13px] text-text-muted">
            <KeyRound className="size-4 shrink-0" />
            <span>Use an API key to automate panel operations via HTTP requests.</span>
          </div>
          {user.apiKey ? (
            <div className="flex items-center gap-2">
              <Input mono readOnly value={user.apiKey} />
              <Button
                variant="outline"
                onClick={() => {
                  navigator.clipboard?.writeText(user.apiKey);
                  toast.success("Copied API key");
                }}
              >
                <Copy className="size-3.5" />
              </Button>
            </div>
          ) : (
            <p className="text-[13px] text-text-muted">No API key is currently active.</p>
          )}
          <div className="flex gap-2">
            <Button variant="primary" size="sm" loading={loadingKey} onClick={() => handleToggleApiKey(true)}>
              {user.apiKey ? "Regenerate Key" : "Generate Key"}
            </Button>
            {user.apiKey && (
              <Button variant="danger" size="sm" loading={loadingKey} onClick={() => handleToggleApiKey(false)}>
                Revoke
              </Button>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
