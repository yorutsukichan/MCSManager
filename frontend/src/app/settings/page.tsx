"use client";

import React, { useEffect, useRef, useState } from "react";
import { Upload, RotateCcw, Save, ArrowUpCircle } from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Field,
  Input,
  Select,
  Spinner,
  Switch,
  Tabs
} from "@/components/ui";
import { useDialog } from "@/components/ui/DialogProvider";
import { layoutApi, settingsApi, upgradeApi } from "@/lib/api";
import { useAppearance, type AppearanceConfig, type ThemeMode } from "@/lib/appearance";
import {
  DEFAULT_GLASS_BLUR,
  DEFAULT_SURFACE_COVER,
  MAX_GLASS_BLUR,
  MAX_SURFACE_COVER,
  MIN_GLASS_BLUR,
  MIN_SURFACE_COVER
} from "@/lib/appearanceColors";
import { SUPPORTED_LANGUAGES, useI18n } from "@/lib/i18n";

export default function SettingsPage() {
  const { t, locale, setLocale } = useI18n();
  const { toast, confirm } = useDialog();
  const {
    themeMode,
    setThemeMode,
    config: savedAppearance,
    previewAppearance,
    cancelPreview,
    saveAppearance,
    resetAppearance
  } = useAppearance();

  const [tab, setTab] = useState("appearance");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Panel system settings
  const [sysCfg, setSysCfg] = useState<Record<string, any>>({});

  // Appearance draft
  const [appDraft, setAppDraft] = useState<AppearanceConfig>(savedAppearance);
  const bgFileRef = useRef<HTMLInputElement>(null);
  const logoFileRef = useRef<HTMLInputElement>(null);

  // Upgrade state
  const [upgradeInfo, setUpgradeInfo] = useState<any>(null);
  const [upgrading, setUpgrading] = useState(false);

  useEffect(() => {
    setAppDraft(savedAppearance);
  }, [savedAppearance]);

  useEffect(() => {
    return () => cancelPreview();
  }, [cancelPreview]);

  useEffect(() => {
    settingsApi
      .get()
      .then((res) => setSysCfg(res || {}))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const updateDraft = (patch: Partial<AppearanceConfig>) => {
    const next = { ...appDraft, ...patch };
    setAppDraft(next);
    previewAppearance(next);
  };

  const handleUploadImage = async (file: File, field: "backgroundImage" | "logoImage") => {
    try {
      const path = await layoutApi.uploadAsset(file);
      updateDraft({ [field]: `/upload_files/${path}` });
      toast.success("Image uploaded — click Save Appearance to persist");
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleSaveAppearance = async () => {
    setSaving(true);
    try {
      await saveAppearance(appDraft);
      toast.success("Appearance saved");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleResetAppearance = async () => {
    const ok = await confirm({
      title: "Reset appearance to defaults?",
      description: "Restores gallery-white monochrome palette, 40% fill coverage, and 10px glass blur."
    });
    if (!ok) return;
    setSaving(true);
    try {
      await resetAppearance();
      toast.success("Appearance reset");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSystem = async () => {
    setSaving(true);
    try {
      await settingsApi.set(sysCfg);
      toast.success("Panel settings saved");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleCheckUpgrade = async () => {
    try {
      const info = await upgradeApi.panelInfo();
      setUpgradeInfo(info);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleRunUpgrade = async () => {
    const ok = await confirm({
      title: "Upgrade Panel now?",
      description: "The panel will download the latest release and restart.",
      danger: true
    });
    if (!ok) return;
    setUpgrading(true);
    try {
      await upgradeApi.upgradePanel();
      toast.success("Upgrade triggered");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setUpgrading(false);
    }
  };

  return (
    <AppShell title={t("TXT_CODE_b5c7b82d") || "Settings"} subtitle="Panel & appearance configuration">
      <div className="flex flex-col gap-4 max-w-[920px]">
        <Tabs
          activeKey={tab}
          onChange={setTab}
          items={[
            { key: "appearance", label: "Appearance" },
            { key: "general", label: "General" },
            { key: "sso", label: "Security & SSO" },
            { key: "system", label: "System" }
          ]}
        />

        {tab === "appearance" && (
          <Card className="flex flex-col gap-5">
            <CardHeader
              title="Visual System & Glass Appearance"
              description="DESIGN.md monochrome ink-ladder with 40% fill coverage and 10px backdrop blur over a background photo."
              actions={
                <>
                  <Button variant="outline" size="sm" onClick={handleResetAppearance}>
                    <RotateCcw className="size-3.5" />
                    Reset
                  </Button>
                  <Button variant="primary" size="sm" loading={saving} onClick={handleSaveAppearance}>
                    <Save className="size-3.5" />
                    Save Appearance
                  </Button>
                </>
              }
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Theme Mode">
                <Select
                  value={themeMode}
                  onChange={(e) => setThemeMode(e.target.value as ThemeMode)}
                >
                  <option value="auto">System</option>
                  <option value="light">Light (Gallery White)</option>
                  <option value="dark">Dark (Ink Inverted)</option>
                </Select>
              </Field>
              <Field label="Page Title">
                <Input
                  value={appDraft.pageTitle || ""}
                  onChange={(e) => updateDraft({ pageTitle: e.target.value })}
                  placeholder="MCSManager"
                />
              </Field>
            </div>

            {/* Background Photo & Logo */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Background Photo URL" hint="Activates 78% photo veil + glass panels">
                <div className="flex gap-2">
                  <Input
                    value={appDraft.backgroundImage || ""}
                    onChange={(e) => updateDraft({ backgroundImage: e.target.value })}
                    placeholder="https://... or upload"
                  />
                  <input
                    ref={bgFileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleUploadImage(f, "backgroundImage");
                      e.target.value = "";
                    }}
                  />
                  <Button variant="outline" onClick={() => bgFileRef.current?.click()}>
                    <Upload className="size-3.5" />
                  </Button>
                </div>
              </Field>

              <Field label="Logo Image URL">
                <div className="flex gap-2">
                  <Input
                    value={appDraft.logoImage || ""}
                    onChange={(e) => updateDraft({ logoImage: e.target.value })}
                    placeholder="Optional custom logo"
                  />
                  <input
                    ref={logoFileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleUploadImage(f, "logoImage");
                      e.target.value = "";
                    }}
                  />
                  <Button variant="outline" onClick={() => logoFileRef.current?.click()}>
                    <Upload className="size-3.5" />
                  </Button>
                </div>
              </Field>
            </div>

            {/* Custom Page & Panel Colors */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field
                label="Page Colour (--canvas)"
                hint="Leave empty for theme default (#ffffff / #141414)"
              >
                <div className="flex items-center gap-2.5">
                  <input
                    type="color"
                    className="ac-color"
                    value={appDraft.pageColor || "#ffffff"}
                    onChange={(e) => updateDraft({ pageColor: e.target.value })}
                  />
                  <Input
                    mono
                    value={appDraft.pageColor || ""}
                    onChange={(e) => updateDraft({ pageColor: e.target.value })}
                    placeholder="#ffffff"
                  />
                  {appDraft.pageColor && (
                    <Button variant="ghost" size="sm" onClick={() => updateDraft({ pageColor: "" })}>
                      Clear
                    </Button>
                  )}
                </div>
              </Field>

              <Field
                label="Panel Colour (--surface-base)"
                hint="Derives ink ladder by luminance (threshold 0.179)"
              >
                <div className="flex items-center gap-2.5">
                  <input
                    type="color"
                    className="ac-color"
                    value={appDraft.panelColor || "#f3f3f3"}
                    onChange={(e) => updateDraft({ panelColor: e.target.value })}
                  />
                  <Input
                    mono
                    value={appDraft.panelColor || ""}
                    onChange={(e) => updateDraft({ panelColor: e.target.value })}
                    placeholder="#f3f3f3"
                  />
                  {appDraft.panelColor && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => updateDraft({ panelColor: "" })}
                    >
                      Clear
                    </Button>
                  )}
                </div>
              </Field>
            </div>

            {/* Glass Sliders (40% / 10px defaults) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-hairline-soft">
              <Field
                label={
                  <span className="flex items-center justify-between">
                    <span>Fill Coverage (--surface-cover)</span>
                    <Badge>{appDraft.surfaceCover ?? DEFAULT_SURFACE_COVER}%</Badge>
                  </span>
                }
                hint="DESIGN.md default: 40% (25.6% panel fill)"
              >
                <input
                  type="range"
                  className="ac-range"
                  min={MIN_SURFACE_COVER}
                  max={MAX_SURFACE_COVER}
                  value={appDraft.surfaceCover ?? DEFAULT_SURFACE_COVER}
                  onChange={(e) => updateDraft({ surfaceCover: Number(e.target.value) })}
                />
              </Field>

              <Field
                label={
                  <span className="flex items-center justify-between">
                    <span>Glass Blur (--glass-blur)</span>
                    <Badge>{appDraft.glassBlur ?? DEFAULT_GLASS_BLUR}px</Badge>
                  </span>
                }
                hint="DESIGN.md default: 10px"
              >
                <input
                  type="range"
                  className="ac-range"
                  min={MIN_GLASS_BLUR}
                  max={MAX_GLASS_BLUR}
                  value={appDraft.glassBlur ?? DEFAULT_GLASS_BLUR}
                  onChange={(e) => updateDraft({ glassBlur: Number(e.target.value) })}
                />
              </Field>
            </div>
          </Card>
        )}

        {tab === "general" && (
          <Card className="flex flex-col gap-4">
            <CardHeader
              title="General Panel Configuration"
              actions={
                <Button variant="primary" size="sm" loading={saving} onClick={handleSaveSystem}>
                  <Save className="size-3.5" />
                  Save Settings
                </Button>
              }
            />
            {loading ? (
              <div className="py-10 flex justify-center">
                <Spinner />
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Default Language">
                    <Select
                      value={sysCfg.language || locale}
                      onChange={(e) => {
                        setSysCfg({ ...sysCfg, language: e.target.value });
                        void setLocale(e.target.value);
                      }}
                    >
                      {SUPPORTED_LANGUAGES.map((l) => (
                        <option key={l.value} value={l.value}>
                          {l.label}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="HTTP Port" hint="Requires panel restart">
                    <Input
                      type="number"
                      mono
                      value={sysCfg.httpPort ?? 23333}
                      onChange={(e) => setSysCfg({ ...sysCfg, httpPort: Number(e.target.value) })}
                    />
                  </Field>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="URL Prefix" hint="e.g. /mcsm (optional)">
                    <Input
                      mono
                      value={sysCfg.prefix || ""}
                      onChange={(e) => setSysCfg({ ...sysCfg, prefix: e.target.value })}
                    />
                  </Field>
                  <Field label="Login Page Notice">
                    <Input
                      value={sysCfg.loginInfo || ""}
                      onChange={(e) => setSysCfg({ ...sysCfg, loginInfo: e.target.value })}
                    />
                  </Field>
                </div>

                <div className="flex flex-col gap-3 rounded-card bg-field p-3.5">
                  <Switch
                    checked={Boolean(sysCfg.canFileManager)}
                    onChange={(v) => setSysCfg({ ...sysCfg, canFileManager: v })}
                    label="Allow regular users to access File Manager"
                  />
                  <Switch
                    checked={Boolean(sysCfg.allowChangeCmd)}
                    onChange={(v) => setSysCfg({ ...sysCfg, allowChangeCmd: v })}
                    label="Allow regular users to edit instance startup command"
                  />
                  <Switch
                    checked={Boolean(sysCfg.gzip)}
                    onChange={(v) => setSysCfg({ ...sysCfg, gzip: v })}
                    label="Enable HTTP Gzip compression"
                  />
                  <Switch
                    checked={Boolean(sysCfg.reverseProxyMode)}
                    onChange={(v) => setSysCfg({ ...sysCfg, reverseProxyMode: v })}
                    label="Reverse proxy mode (trust X-Real-IP / X-Forwarded-For)"
                  />
                </div>
              </div>
            )}
          </Card>
        )}

        {tab === "sso" && (
          <Card className="flex flex-col gap-4">
            <CardHeader
              title="Single Sign-On (OIDC / OAuth2)"
              actions={
                <Button variant="primary" size="sm" loading={saving} onClick={handleSaveSystem}>
                  <Save className="size-3.5" />
                  Save SSO
                </Button>
              }
            />
            <div className="flex flex-col gap-3 rounded-card bg-field p-3.5">
              <Switch
                checked={Boolean(sysCfg.ssoEnabled)}
                onChange={(v) => setSysCfg({ ...sysCfg, ssoEnabled: v })}
                label="Enable SSO"
              />
              <Switch
                checked={Boolean(sysCfg.ssoOnlyMode)}
                onChange={(v) => setSysCfg({ ...sysCfg, ssoOnlyMode: v })}
                label="SSO-only login (hide password form)"
              />
              <Switch
                checked={Boolean(sysCfg.ssoAutoRedirect)}
                onChange={(v) => setSysCfg({ ...sysCfg, ssoAutoRedirect: v })}
                label="Automatically redirect to SSO provider"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Provider Name">
                <Input
                  value={sysCfg.ssoProviderName || ""}
                  onChange={(e) => setSysCfg({ ...sysCfg, ssoProviderName: e.target.value })}
                  placeholder="Authentik / Keycloak / GitHub"
                />
              </Field>
              <Field label="Issuer / Discovery URL">
                <Input
                  mono
                  value={sysCfg.ssoIssuer || ""}
                  onChange={(e) => setSysCfg({ ...sysCfg, ssoIssuer: e.target.value })}
                />
              </Field>
              <Field label="Client ID">
                <Input
                  mono
                  value={sysCfg.ssoClientId || ""}
                  onChange={(e) => setSysCfg({ ...sysCfg, ssoClientId: e.target.value })}
                />
              </Field>
              <Field label="Client Secret">
                <Input
                  mono
                  type="password"
                  value={sysCfg.ssoClientSecret || ""}
                  onChange={(e) => setSysCfg({ ...sysCfg, ssoClientSecret: e.target.value })}
                />
              </Field>
            </div>
          </Card>
        )}

        {tab === "system" && (
          <Card className="flex flex-col gap-4">
            <CardHeader
              title="System & Updates"
              description="Check for new MCSManager panel releases."
              actions={
                <Button variant="outline" size="sm" onClick={handleCheckUpgrade}>
                  Check Updates
                </Button>
              }
            />
            {upgradeInfo ? (
              <div className="flex items-center justify-between rounded-card bg-field p-3.5">
                <div>
                  <div className="text-[13.5px] font-semibold text-ink">
                    Current: {upgradeInfo.currentVersion || "—"} · Latest:{" "}
                    {upgradeInfo.latestVersion || "—"}
                  </div>
                  <div className="text-[12px] text-text-muted">
                    {upgradeInfo.hasUpdate ? "A new version is available." : "Panel is up to date."}
                  </div>
                </div>
                {upgradeInfo.hasUpdate && (
                  <Button variant="primary" size="sm" loading={upgrading} onClick={handleRunUpgrade}>
                    <ArrowUpCircle className="size-3.5" />
                    Upgrade Now
                  </Button>
                )}
              </div>
            ) : (
              <p className="text-[13px] text-text-muted">
                Click &quot;Check Updates&quot; to query the latest panel release.
              </p>
            )}
          </Card>
        )}
      </div>
    </AppShell>
  );
}
