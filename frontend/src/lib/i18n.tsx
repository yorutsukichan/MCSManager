"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import enUS from "@languages/en_US.json";

export interface LanguageOption {
  value: string;
  label: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { value: "en_us", label: "English" },
  { value: "zh_cn", label: "简体中文" },
  { value: "zh_tw", label: "繁體中文" },
  { value: "ja_jp", label: "日本語" },
  { value: "ko_kr", label: "한국어" },
  { value: "de_de", label: "Deutsch" },
  { value: "es_es", label: "Español" },
  { value: "fr_fr", label: "Français" },
  { value: "pt_br", label: "Português (BR)" },
  { value: "ru_ru", label: "Русский" },
  { value: "th_th", label: "ภาษาไทย" },
  { value: "tr_tr", label: "Türkçe" }
];

type Dict = Record<string, string>;

const LANGUAGE_LOADERS: Record<string, () => Promise<{ default: Dict }>> = {
  en_us: async () => ({ default: enUS as Dict }),
  zh_cn: () => import("@languages/zh_CN.json") as Promise<{ default: Dict }>,
  zh_tw: () => import("@languages/zh_TW.json") as Promise<{ default: Dict }>,
  ja_jp: () => import("@languages/ja_JP.json") as Promise<{ default: Dict }>,
  ko_kr: () => import("@languages/ko_KR.json") as Promise<{ default: Dict }>,
  de_de: () => import("@languages/de_DE.json") as Promise<{ default: Dict }>,
  es_es: () => import("@languages/es_ES.json") as Promise<{ default: Dict }>,
  fr_fr: () => import("@languages/fr_FR.json") as Promise<{ default: Dict }>,
  pt_br: () => import("@languages/pt_BR.json") as Promise<{ default: Dict }>,
  ru_ru: () => import("@languages/ru_RU.json") as Promise<{ default: Dict }>,
  th_th: () => import("@languages/th_TH.json") as Promise<{ default: Dict }>,
  tr_tr: () => import("@languages/tr_TR.json") as Promise<{ default: Dict }>
};

const STORAGE_KEY = "LANGUAGE";

export function normalizeLocale(raw?: string | null): string {
  if (!raw) return "en_us";
  const lower = raw.trim().toLowerCase().replace("-", "_");
  if (LANGUAGE_LOADERS[lower]) return lower;
  if (lower.startsWith("zh_tw") || lower.startsWith("zh_hk") || lower.startsWith("zh_hant")) {
    return "zh_tw";
  }
  if (lower.startsWith("zh")) return "zh_cn";
  if (lower.startsWith("ja")) return "ja_jp";
  if (lower.startsWith("ko")) return "ko_kr";
  if (lower.startsWith("de")) return "de_de";
  if (lower.startsWith("es")) return "es_es";
  if (lower.startsWith("fr")) return "fr_fr";
  if (lower.startsWith("pt")) return "pt_br";
  if (lower.startsWith("ru")) return "ru_ru";
  if (lower.startsWith("th")) return "th_th";
  if (lower.startsWith("tr")) return "tr_tr";
  return "en_us";
}

export function interpolate(template: string, params?: Record<string, unknown>): string {
  if (!params) return template;
  return template.replace(/\{\{?\s*([a-zA-Z0-9_.-]+)\s*\}?\}/g, (match, key) => {
    const value = params[key];
    return value === undefined || value === null ? match : String(value);
  });
}

interface I18nContextValue {
  locale: string;
  setLocale: (locale: string) => Promise<void>;
  t: (key: string, params?: Record<string, unknown>) => string;
}

const I18nContext = createContext<I18nContextValue>({
  locale: "en_us",
  setLocale: async () => {},
  t: (k) => (enUS as Dict)[k] ?? k
});

export function I18nProvider({
  initialLocale,
  children
}: {
  initialLocale?: string;
  children: React.ReactNode;
}) {
  const [locale, setLocaleState] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return normalizeLocale(saved);
    }
    return normalizeLocale(initialLocale);
  });
  const [dict, setDict] = useState<Dict>(enUS as Dict);

  const loadLocale = useCallback(async (target: string) => {
    const normalized = normalizeLocale(target);
    const loader = LANGUAGE_LOADERS[normalized] ?? LANGUAGE_LOADERS.en_us;
    try {
      const mod = await loader();
      setDict({ ...(enUS as Dict), ...mod.default });
      setLocaleState(normalized);
      if (typeof window !== "undefined") {
        localStorage.setItem(STORAGE_KEY, normalized);
        document.documentElement.lang = normalized.replace("_", "-");
      }
    } catch {
      setDict(enUS as Dict);
    }
  }, []);

  useEffect(() => {
    void loadLocale(locale);
  }, [loadLocale, locale]);

  useEffect(() => {
    if (initialLocale && typeof window !== "undefined" && !localStorage.getItem(STORAGE_KEY)) {
      void loadLocale(initialLocale);
    }
  }, [initialLocale, loadLocale]);

  const t = useCallback(
    (key: string, params?: Record<string, unknown>) => {
      const template = dict[key] ?? (enUS as Dict)[key] ?? key;
      return interpolate(template, params);
    },
    [dict]
  );

  return (
    <I18nContext.Provider value={{ locale, setLocale: loadLocale, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}
