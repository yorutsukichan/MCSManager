"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  buildPhotoBackgroundCss,
  DEFAULT_GLASS_BLUR,
  DEFAULT_SURFACE_COVER,
  deriveAppearancePalette,
  type AppearanceSettings,
  type DerivedAppearance
} from "./appearanceColors";
import { layoutApi } from "./api";

export type ThemeMode = "light" | "dark" | "auto";

export interface AppearanceConfig extends AppearanceSettings {
  backgroundImage?: string;
  logoImage?: string;
  pageTitle?: string;
}

interface AppearanceContextValue {
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  config: AppearanceConfig;
  derived: DerivedAppearance;
  previewAppearance: (draft: AppearanceConfig) => void;
  cancelPreview: () => void;
  saveAppearance: (next: AppearanceConfig) => Promise<void>;
  resetAppearance: () => Promise<void>;
}

const THEME_STORAGE_KEY = "mcsm:theme";
const CACHE_STORAGE_KEY = "mcsm:appearance-cache";

const DEFAULT_CONFIG: AppearanceConfig = {
  pageTitle: "MCSManager",
  logoImage: "",
  backgroundImage: "",
  pageColor: "",
  panelColor: "",
  surfaceCover: DEFAULT_SURFACE_COVER,
  glassBlur: DEFAULT_GLASS_BLUR
};

const AppearanceContext = createContext<AppearanceContextValue | null>(null);

function resolveSystemDark(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
}

function applyPaletteToDom(derived: DerivedAppearance, bgImage?: string) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.setAttribute("data-theme", derived.colorScheme);
  root.style.colorScheme = derived.colorScheme;

  for (const [key, value] of Object.entries(derived.vars)) {
    root.style.setProperty(key, value);
  }

  const trimmedBg = (bgImage || "").trim();
  if (trimmedBg) {
    const bgCss = buildPhotoBackgroundCss(trimmedBg, derived.canvas);
    root.style.setProperty("--bg-image", bgCss);
    root.setAttribute("data-bg-image", "true");
    root.setAttribute("data-glass", "true");
  } else {
    root.style.setProperty("--bg-image", "none");
    root.removeAttribute("data-bg-image");
    root.removeAttribute("data-glass");
  }
}

function persistPrepaintCache(derived: DerivedAppearance, bgImage?: string) {
  if (typeof window === "undefined") return;
  try {
    const trimmedBg = (bgImage || "").trim();
    localStorage.setItem(
      CACHE_STORAGE_KEY,
      JSON.stringify({
        scheme: derived.colorScheme,
        vars: derived.vars,
        bgImageCss: trimmedBg ? buildPhotoBackgroundCss(trimmedBg, derived.canvas) : ""
      })
    );
  } catch {
    // ignore storage quota errors
  }
}

export function AppearanceProvider({ children }: { children: React.ReactNode }) {
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === "light" || saved === "dark" || saved === "auto") return saved;
    }
    return "auto";
  });
  const [systemDark, setSystemDark] = useState<boolean>(resolveSystemDark);
  const [config, setConfig] = useState<AppearanceConfig>(DEFAULT_CONFIG);
  const [previewDraft, setPreviewDraft] = useState<AppearanceConfig | null>(null);
  const layoutSnapshotRef = useRef<IPageLayoutConfig[]>([]);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Load persisted __settings__.theme from panel layout.json
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const raw = await layoutApi.get();
        const parsed = typeof raw === "string" ? (JSON.parse(raw) as IPageLayoutConfig[]) : [];
        if (!active || !Array.isArray(parsed)) return;
        layoutSnapshotRef.current = parsed;
        const settingsPage = parsed.find((p) => p.page === "__settings__");
        const theme = settingsPage?.theme;
        if (theme) {
          const next: AppearanceConfig = {
            pageTitle: theme.pageTitle || "MCSManager",
            logoImage: theme.logoImage || "",
            backgroundImage: theme.backgroundImage || "",
            pageColor: theme.pageColor || "",
            panelColor: theme.panelColor || "",
            surfaceCover: theme.surfaceCover ?? DEFAULT_SURFACE_COVER,
            glassBlur: theme.glassBlur ?? DEFAULT_GLASS_BLUR
          };
          setConfig(next);
          if (next.pageTitle && typeof document !== "undefined") {
            document.title = next.pageTitle;
          }
        }
      } catch {
        // Fallback to default appearance
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const activeConfig = previewDraft ?? config;
  const isDarkFallback = themeMode === "dark" || (themeMode === "auto" && systemDark);
  const hasBgImage = Boolean(activeConfig.backgroundImage?.trim());

  const derived = useMemo(
    () => deriveAppearancePalette(activeConfig, isDarkFallback, hasBgImage),
    [activeConfig, isDarkFallback, hasBgImage]
  );

  useEffect(() => {
    applyPaletteToDom(derived, activeConfig.backgroundImage);
    if (!previewDraft) {
      persistPrepaintCache(derived, activeConfig.backgroundImage);
    }
  }, [derived, activeConfig.backgroundImage, previewDraft]);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    setThemeModeState(mode);
    if (typeof window !== "undefined") {
      localStorage.setItem(THEME_STORAGE_KEY, mode);
    }
  }, []);

  /** Coalesced rAF live preview (DESIGN.md §9.5 — no storage write during gesture). */
  const previewAppearance = useCallback((draft: AppearanceConfig) => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      setPreviewDraft(draft);
      rafRef.current = null;
    });
  }, []);

  const cancelPreview = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setPreviewDraft(null);
  }, []);

  const saveAppearance = useCallback(async (next: AppearanceConfig) => {
    const pages = [...layoutSnapshotRef.current];
    const idx = pages.findIndex((p) => p.page === "__settings__");
    const themePayload: IPageLayoutConfig["theme"] = {
      ...(idx >= 0 ? pages[idx].theme : {}),
      pageTitle: next.pageTitle || "MCSManager",
      logoImage: next.logoImage || "",
      backgroundImage: next.backgroundImage || "",
      pageColor: next.pageColor || "",
      panelColor: next.panelColor || "",
      surfaceCover: next.surfaceCover ?? DEFAULT_SURFACE_COVER,
      glassBlur: next.glassBlur ?? DEFAULT_GLASS_BLUR
    };
    if (idx >= 0) {
      pages[idx] = { ...pages[idx], theme: themePayload };
    } else {
      pages.unshift({ page: "__settings__", items: [], theme: themePayload });
    }
    await layoutApi.set(pages);
    layoutSnapshotRef.current = pages;
    setPreviewDraft(null);
    setConfig(next);
    if (next.pageTitle && typeof document !== "undefined") {
      document.title = next.pageTitle;
    }
  }, []);

  const resetAppearance = useCallback(async () => {
    await saveAppearance(DEFAULT_CONFIG);
  }, [saveAppearance]);

  return (
    <AppearanceContext.Provider
      value={{
        themeMode,
        setThemeMode,
        config,
        derived,
        previewAppearance,
        cancelPreview,
        saveAppearance,
        resetAppearance
      }}
    >
      {children}
    </AppearanceContext.Provider>
  );
}

export function useAppearance() {
  const ctx = useContext(AppearanceContext);
  if (!ctx) throw new Error("useAppearance must be used inside AppearanceProvider");
  return ctx;
}
