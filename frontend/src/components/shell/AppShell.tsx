"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Server,
  HardDrive,
  Users,
  ScrollText,
  Settings,
  Sun,
  Moon,
  Menu as MenuIcon,
  X,
  ArrowLeft,
  Terminal,
  FolderOpen,
  FileSliders,
  Clock,
  Puzzle
} from "lucide-react";
import { cn } from "@/lib/cn";
import { Avatar, IconButton, Presence, ScrollArea, type PresenceStatus } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { useAppearance } from "@/lib/appearance";
import { useI18n } from "@/lib/i18n";
import { instanceRoute, ROUTES } from "@/lib/routes";
import { AccountModal } from "./AccountModal";

export interface InstanceNavContext {
  daemonId: string;
  instanceId: string;
  name: string;
  status: PresenceStatus;
  statusLabel: string;
}

export interface AppShellProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  instanceContext?: InstanceNavContext;
  children: React.ReactNode;
  noPadding?: boolean;
}

export function AppShell({
  title,
  subtitle,
  actions,
  instanceContext,
  children,
  noPadding = false
}: AppShellProps) {
  const pathname = usePathname() || "/";
  const cleanPath = pathname.replace(/\/+$/, "") || "/";
  const { user, isAdmin } = useAuth();
  const { derived, themeMode, setThemeMode, config } = useAppearance();
  const { t } = useI18n();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  const navItems = isAdmin
    ? [
        { href: ROUTES.OVERVIEW, label: t("TXT_CODE_84fbe277") || "Overview", icon: LayoutDashboard },
        { href: ROUTES.INSTANCES, label: t("TXT_CODE_e21473bc") || "Instances", icon: Server },
        { href: ROUTES.NODES, label: t("TXT_CODE_e076d90b") || "Nodes", icon: HardDrive },
        { href: ROUTES.USERS, label: t("TXT_CODE_1deaa2dd") || "Users", icon: Users },
        { href: ROUTES.AUDIT, label: t("TXT_CODE_ea1600d2") || "Audit", icon: ScrollText },
        { href: ROUTES.SETTINGS, label: t("TXT_CODE_b5c7b82d") || "Settings", icon: Settings }
      ]
    : [
        { href: ROUTES.MY_INSTANCES, label: t("TXT_CODE_e21473bc") || "Instances", icon: Server }
      ];

  const isNavActive = (href: string) => {
    if (href === ROUTES.INSTANCES && cleanPath.startsWith("/instance/")) return true;
    return cleanPath === href || cleanPath.startsWith(`${href}/`);
  };

  const toggleTheme = () => {
    if (themeMode === "dark" || (themeMode === "auto" && derived.isDark)) {
      setThemeMode("light");
    } else {
      setThemeMode("dark");
    }
  };

  const instanceNavLinks = instanceContext
    ? [
        {
          href: instanceRoute("console", instanceContext.daemonId, instanceContext.instanceId),
          match: ROUTES.INSTANCE_CONSOLE,
          label: t("TXT_CODE_524e3036") || "Console",
          icon: Terminal
        },
        {
          href: instanceRoute("files", instanceContext.daemonId, instanceContext.instanceId),
          match: ROUTES.INSTANCE_FILES,
          label: t("TXT_CODE_ae533703") || "Files",
          icon: FolderOpen
        },
        {
          href: instanceRoute("configs", instanceContext.daemonId, instanceContext.instanceId),
          match: ROUTES.INSTANCE_CONFIGS,
          label: t("TXT_CODE_d07742fe") || "Config Files",
          icon: FileSliders
        },
        {
          href: instanceRoute("schedules", instanceContext.daemonId, instanceContext.instanceId),
          match: ROUTES.INSTANCE_SCHEDULES,
          label: t("TXT_CODE_b7d026f8") || "Schedules",
          icon: Clock
        },
        {
          href: instanceRoute("mods", instanceContext.daemonId, instanceContext.instanceId),
          match: ROUTES.INSTANCE_MODS,
          label: t("TXT_CODE_MOD_MANAGER") || "Mods",
          icon: Puzzle
        }
      ]
    : [];

  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-canvas ac-glass-gap">
      {/* Desktop grid shell (DESIGN.md §10.1) & Mobile push-aside shell (DESIGN.md §10.2) */}
      <div
        className={cn(
          "flex h-full w-full transition-transform duration-150 ease-out md:translate-x-0",
          mobileNavOpen ? "translate-x-[280px] md:translate-x-0" : "translate-x-0"
        )}
      >
        {/* Mobile off-screen left navigation (pushed into view with main column) */}
        <div className="fixed top-0 bottom-0 -left-[280px] w-[280px] p-2 flex gap-2 md:hidden bg-canvas ac-glass-gap">
          <aside className="flex w-[68px] shrink-0 flex-col items-center justify-between rounded-sheet border border-hairline-soft bg-canvas-soft ac-glass py-3">
            <div className="flex flex-col items-center gap-2">
              <Link
                href={isAdmin ? ROUTES.INSTANCES : ROUTES.MY_INSTANCES}
                onClick={() => setMobileNavOpen(false)}
                className="flex size-11 items-center justify-center rounded-[30%] bg-primary text-on-primary font-bold text-[15px] overflow-hidden"
              >
                {config.logoImage ? (
                  <img src={config.logoImage} alt="Logo" className="size-full object-cover" />
                ) : (
                  "M"
                )}
              </Link>
              <div className="my-1 h-px w-7 bg-hairline" />
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = isNavActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileNavOpen(false)}
                    title={item.label}
                    className={cn(
                      "relative flex size-11 items-center justify-center rounded-pill transition-colors",
                      active ? "bg-ink/8 text-ink" : "text-text-muted hover:bg-ink/5 hover:text-ink"
                    )}
                  >
                    {active && (
                      <span className="absolute -left-[12px] h-7 w-1 rounded-r-pill bg-ink" />
                    )}
                    <Icon className="size-[18px]" />
                  </Link>
                );
              })}
            </div>
            <div className="flex flex-col items-center gap-2">
              <IconButton aria-label="Toggle theme" onClick={toggleTheme}>
                {derived.isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
              </IconButton>
              {user && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    setAccountOpen(true);
                  }}
                  className="cursor-pointer rounded-pill"
                  aria-label="Account"
                >
                  <Avatar name={user.userName} size={34} />
                </button>
              )}
            </div>
          </aside>

          <aside className="flex flex-1 min-w-0 flex-col rounded-sheet border border-hairline-soft bg-canvas-soft ac-glass p-2.5">
            <div className="flex items-center justify-between px-1.5 py-1 mb-2">
              <span className="text-[13.5px] font-[652] text-ink truncate">
                {config.pageTitle || "MCSManager"}
              </span>
              <IconButton aria-label="Close menu" size="sm" onClick={() => setMobileNavOpen(false)}>
                <X className="size-4" />
              </IconButton>
            </div>
            <ScrollArea className="flex-1">
              <div className="flex flex-col gap-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = isNavActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileNavOpen(false)}
                      className={cn(
                        "flex items-center gap-2.5 rounded-control px-2.5 py-2 text-[14px] transition-colors",
                        active
                          ? "bg-ink/8 text-ink font-semibold"
                          : "text-text-muted hover:bg-ink/5 hover:text-ink"
                      )}
                    >
                      <Icon className="size-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
                {instanceContext && (
                  <>
                    <div className="my-2 h-px bg-hairline-soft" />
                    <div className="px-2.5 py-1 text-[11.5px] font-semibold uppercase tracking-[0.04em] text-text-muted truncate">
                      {instanceContext.name}
                    </div>
                    {instanceNavLinks.map((item) => {
                      const Icon = item.icon;
                      const active = cleanPath === item.match;
                      return (
                        <Link
                          key={item.match}
                          href={item.href}
                          onClick={() => setMobileNavOpen(false)}
                          className={cn(
                            "flex items-center gap-2.5 rounded-control px-2.5 py-2 text-[13.5px] transition-colors",
                            active
                              ? "bg-ink/8 text-ink font-semibold"
                              : "text-text-muted hover:bg-ink/5 hover:text-ink"
                          )}
                        >
                          <Icon className="size-4 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </Link>
                      );
                    })}
                  </>
                )}
              </div>
            </ScrollArea>
          </aside>
        </div>

        {/* Desktop Rail Column (80px, DESIGN.md §10.1) */}
        <div className="hidden md:flex w-[80px] shrink-0 p-2 bg-canvas ac-glass-gap">
          <aside className="flex w-full flex-col items-center justify-between rounded-sheet border border-hairline-soft bg-canvas-soft ac-glass py-3">
            <div className="flex flex-col items-center gap-2">
              <Link
                href={isAdmin ? ROUTES.INSTANCES : ROUTES.MY_INSTANCES}
                title={config.pageTitle || "MCSManager"}
                className="flex size-11 items-center justify-center rounded-[30%] bg-primary text-on-primary font-[652] text-[15px] overflow-hidden transition-opacity hover:opacity-90"
              >
                {config.logoImage ? (
                  <img src={config.logoImage} alt="Logo" className="size-full object-cover" />
                ) : (
                  "M"
                )}
              </Link>
              <div className="my-1 h-px w-7 bg-hairline" />
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = isNavActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={item.label}
                    className={cn(
                      "group relative flex size-11 items-center justify-center rounded-pill transition-colors",
                      active ? "bg-ink/8 text-ink" : "text-text-muted hover:bg-ink/5 hover:text-ink"
                    )}
                  >
                    <span
                      className={cn(
                        "absolute -left-[10px] w-1 h-8 rounded-r-pill bg-ink transition-transform duration-150",
                        active ? "scale-y-100" : "scale-y-0 group-hover:scale-y-[0.5625]"
                      )}
                    />
                    <Icon className="size-[19px]" />
                  </Link>
                );
              })}
            </div>

            <div className="flex flex-col items-center gap-2">
              <IconButton aria-label="Toggle theme" onClick={toggleTheme}>
                {derived.isDark ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
              </IconButton>
              {user && (
                <button
                  type="button"
                  onClick={() => setAccountOpen(true)}
                  title={user.userName}
                  className="cursor-pointer rounded-pill transition-opacity hover:opacity-85"
                  aria-label="Open account settings"
                >
                  <Avatar name={user.userName} size={36} />
                </button>
              )}
            </div>
          </aside>
        </div>

        {/* Desktop Secondary Context Panel (244px when viewing an instance, DESIGN.md §10.1) */}
        {instanceContext && (
          <div className="hidden md:flex w-[244px] shrink-0 py-2 pr-2 bg-canvas ac-glass-gap">
            <aside className="flex w-full flex-col rounded-sheet border border-hairline-soft bg-canvas-soft ac-glass overflow-hidden">
              <div className="px-3.5 pt-3.5 pb-2.5 border-b border-hairline-soft">
                <Link
                  href={isAdmin ? ROUTES.INSTANCES : ROUTES.MY_INSTANCES}
                  className="inline-flex items-center gap-1.5 text-[12px] text-text-muted hover:text-ink transition-colors mb-2"
                >
                  <ArrowLeft className="size-3.5" />
                  <span>{t("TXT_CODE_e21473bc") || "Instances"}</span>
                </Link>
                <div className="text-[14.5px] font-[652] text-ink truncate" title={instanceContext.name}>
                  {instanceContext.name}
                </div>
                <div className="mt-1">
                  <Presence status={instanceContext.status} label={instanceContext.statusLabel} />
                </div>
              </div>

              <ScrollArea className="flex-1" viewportClassName="p-2">
                <nav className="flex flex-col gap-0.5">
                  {instanceNavLinks.map((item) => {
                    const Icon = item.icon;
                    const active = cleanPath === item.match;
                    return (
                      <Link
                        key={item.match}
                        href={item.href}
                        className={cn(
                          "flex items-center gap-2.5 rounded-control px-2.5 py-2 text-[14px] transition-colors",
                          active
                            ? "bg-ink/8 text-ink font-semibold"
                            : "text-text-muted hover:bg-ink/5 hover:text-ink"
                        )}
                      >
                        <Icon className="size-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </nav>
              </ScrollArea>
            </aside>
          </div>
        )}

        {/* Main Content Column (unpainted --canvas with floating control header strip, DESIGN.md §10.1) */}
        <div className="flex flex-1 min-w-0 flex-col h-full">
          {/* Header Strip */}
          <header className="mx-2 mt-2 flex items-center justify-between gap-3 rounded-card border border-hairline-soft bg-canvas-soft ac-glass px-4 py-2.5 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <IconButton
                aria-label="Toggle navigation"
                size="sm"
                className="md:hidden"
                onClick={() => setMobileNavOpen((v) => !v)}
              >
                <MenuIcon className="size-4" />
              </IconButton>
              <div className="min-w-0">
                <h1 className="text-[15.5px] font-[652] leading-[1.25] text-ink truncate">
                  {title}
                </h1>
                {subtitle && (
                  <p className="text-[12px] text-text-muted leading-[1.33] truncate">{subtitle}</p>
                )}
              </div>
            </div>
            {actions && <div className="flex items-center gap-2 shrink-0 flex-wrap">{actions}</div>}
          </header>

          {/* Main Scrollable Viewport */}
          {noPadding ? (
            <main className="flex-1 min-h-0 flex flex-col p-2">{children}</main>
          ) : (
            <ScrollArea className="flex-1 min-h-0" viewportClassName="p-2 md:p-4">
              <main className="mx-auto w-full max-w-[1440px] pb-6">{children}</main>
            </ScrollArea>
          )}
        </div>
      </div>

      {/* Tap outside to close mobile push-aside nav */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-40 md:hidden"
          style={{ left: 280 }}
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      <AccountModal open={accountOpen} onClose={() => setAccountOpen(false)} />
    </div>
  );
}
