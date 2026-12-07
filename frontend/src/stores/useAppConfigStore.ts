/* eslint-disable no-unused-vars */
import logo from "@/assets/logo.png";
import { useScreen } from "@/hooks/useScreen";
import { getCurrentLang, setLanguage } from "@/lang/i18n";
import {
  buildPhotoBackgroundCss,
  clampGlassBlur,
  clampSurfaceCover,
  DEFAULT_GLASS_BLUR,
  DEFAULT_SURFACE_COVER,
  deriveAppearancePalette,
  normalizeHexColor,
  type AppearanceSettings
} from "@/tools/appearanceColors";
import { AppTheme, THEME_KEY } from "@/types/const";
import { createGlobalState, useBreakpoints, useLocalStorage, usePreferredDark } from "@vueuse/core";
import { theme as antTheme } from "ant-design-vue";
import type { ThemeConfig } from "ant-design-vue/es/config-provider/context";
import { computed, onMounted, reactive, ref, watch } from "vue";
import { useLayoutConfigStore } from "./useLayoutConfig";

const UI_FONT_FAMILY =
  "'Google Sans', 'Inter', ui-sans-serif, system-ui, -apple-system, 'Helvetica Neue', Arial, 'Noto Sans TC', 'PingFang TC', 'Microsoft JhengHei', sans-serif";

export const useAppConfigStore = createGlobalState(() => {
  const isPreferredDark = usePreferredDark();
  const { getSettingsConfig } = useLayoutConfigStore();

  const theme: ThemeConfig = reactive({
    algorithm: antTheme.defaultAlgorithm,
    token: {
      fontSize: 14,
      fontSizeLG: 14,
      fontSizeSM: 12,
      fontSizeXL: 18,
      borderRadius: 10,
      borderRadiusLG: 14,
      borderRadiusSM: 8,
      fontFamily: UI_FONT_FAMILY,
      colorPrimary: "#141414",
      colorTextLightSolid: "#ffffff",
      colorError: "#b3261e",
      boxShadow: "none",
      boxShadowSecondary: "0 24px 64px -24px rgb(20 20 20 / 24%)"
    }
  });
  const appConfig = reactive({
    logoImage: logo as string
  });

  const logoImage = computed(() => appConfig.logoImage);

  const currentTheme = useLocalStorage<AppTheme>(THEME_KEY, AppTheme.LIGHT);

  const isDarkTheme = computed(() => {
    if (currentTheme.value === AppTheme.DARK) return true;
    if (currentTheme.value === AppTheme.AUTO) return isPreferredDark.value;
    return false;
  });

  const { isPhone } = useScreen();
  const backgrounds = reactive({ backgroundImage: "", pBgUrl: "" });
  const backgroundImage = computed(() =>
    isPhone.value ? backgrounds.pBgUrl || backgrounds.backgroundImage : backgrounds.backgroundImage
  );
  const hasBgImage = computed(() => Boolean(backgroundImage.value));

  const appearance = reactive<Required<AppearanceSettings>>({
    pageColor: "",
    panelColor: "",
    surfaceCover: DEFAULT_SURFACE_COVER,
    glassBlur: DEFAULT_GLASS_BLUR
  });

  const derivedAppearance = computed(() =>
    deriveAppearancePalette(appearance, isDarkTheme.value, hasBgImage.value)
  );

  /** Main app nav layout: "left" = sidebar, "right" = top header only. Filled by initAppTheme(). */
  const sidebarPosition = ref<"left" | "right">("left");

  /** Whether to show the left sidebar; when false, only top header (AppHeader) is used. */
  const breakpoints = useBreakpoints({ sidebar: 1400 });
  const isWideEnoughForSidebar = breakpoints.greaterOrEqual("sidebar");
  const useSidebarLayout = computed(
    () => sidebarPosition.value === "left" && isWideEnoughForSidebar.value
  );

  const setBackgroundImage = (
    url: string,
    target: "backgroundImage" | "pBgUrl" = "backgroundImage"
  ) => {
    backgrounds[target] = url;
  };

  const previewAppearance = (next: Partial<AppearanceSettings>) => {
    if (next.pageColor !== undefined) {
      appearance.pageColor = normalizeHexColor(next.pageColor);
    }
    if (next.panelColor !== undefined) {
      appearance.panelColor = normalizeHexColor(next.panelColor);
    }
    if (next.surfaceCover !== undefined) {
      appearance.surfaceCover = clampSurfaceCover(next.surfaceCover, DEFAULT_SURFACE_COVER);
    }
    if (next.glassBlur !== undefined) {
      appearance.glassBlur = clampGlassBlur(next.glassBlur, DEFAULT_GLASS_BLUR);
    }
  };

  const resetAppearance = () => {
    appearance.pageColor = "";
    appearance.panelColor = "";
    appearance.surfaceCover = DEFAULT_SURFACE_COVER;
    appearance.glassBlur = DEFAULT_GLASS_BLUR;
  };

  const syncDomAndAntTheme = () => {
    const derived = derivedAppearance.value;
    const root = document.documentElement;
    const body = document.body;

    theme.algorithm = derived.isDark ? antTheme.darkAlgorithm : antTheme.defaultAlgorithm;
    theme.token = {
      ...theme.token,
      colorPrimary: derived.primary,
      colorTextLightSolid: derived.onPrimary,
      colorError: derived.danger,
      colorBgBase: derived.canvas,
      colorBgContainer: derived.surfaceBase,
      colorBgElevated: derived.surfaceBase,
      colorText: derived.ink,
      colorTextSecondary: derived.textMuted,
      colorBorder: derived.hairline,
      colorBorderSecondary: derived.hairlineSoft,
      borderRadius: 10,
      borderRadiusLG: 14,
      borderRadiusSM: 8,
      fontFamily: UI_FONT_FAMILY,
      boxShadow: "none",
      boxShadowSecondary: "0 24px 64px -24px rgb(20 20 20 / 24%)"
    };

    if (root) {
      root.style.colorScheme = derived.colorScheme;
      for (const [key, value] of Object.entries(derived.vars)) {
        root.style.setProperty(key, value);
      }
      if (hasBgImage.value) {
        root.setAttribute("data-bg-image", "true");
        root.setAttribute("data-glass", "true");
      } else {
        root.removeAttribute("data-bg-image");
        root.removeAttribute("data-glass");
      }
    }

    if (body) {
      if (derived.isDark) {
        body.classList.add("app-dark-theme");
        body.classList.remove("app-light-theme");
      } else {
        body.classList.add("app-light-theme");
        body.classList.remove("app-dark-theme");
      }

      const url = backgroundImage.value;
      if (!url) {
        body.style.removeProperty("background-image");
        body.style.removeProperty("background-size");
        body.style.removeProperty("background-position");
        body.style.removeProperty("background-repeat");
        body.classList.remove("app-light-extend-theme", "app-dark-extend-theme");
      } else {
        body.style.backgroundSize = "cover";
        body.style.backgroundPosition = "center";
        body.style.backgroundRepeat = "no-repeat";
        body.style.backgroundImage = buildPhotoBackgroundCss(url, derived.canvas);
        if (derived.isDark) {
          body.classList.remove("app-light-extend-theme");
          body.classList.add("app-dark-extend-theme");
        } else {
          body.classList.remove("app-dark-extend-theme");
          body.classList.add("app-light-extend-theme");
        }
      }
    }
  };

  watch([backgroundImage, derivedAppearance], () => syncDomAndAntTheme(), { immediate: true });

  const resetTheme = () => (currentTheme.value = AppTheme.LIGHT);

  const applyTheme = () => {
    if (
      isNaN(currentTheme.value) ||
      currentTheme.value < AppTheme.AUTO ||
      currentTheme.value > AppTheme.DARK
    ) {
      resetTheme();
    }
    syncDomAndAntTheme();
  };

  const initAppTheme = async () => {
    applyTheme();
    const frontendSettings = await getSettingsConfig();
    backgrounds.backgroundImage = frontendSettings?.theme?.backgroundImage ?? "";
    backgrounds.pBgUrl = frontendSettings?.theme?.pBgUrl ?? "";
    const pos = frontendSettings?.theme?.sidebarPosition;
    sidebarPosition.value = pos === "left" || pos === "right" ? pos : "right";
    appearance.pageColor = normalizeHexColor(frontendSettings?.theme?.pageColor);
    appearance.panelColor = normalizeHexColor(frontendSettings?.theme?.panelColor);
    appearance.surfaceCover = clampSurfaceCover(
      frontendSettings?.theme?.surfaceCover,
      DEFAULT_SURFACE_COVER
    );
    appearance.glassBlur = clampGlassBlur(frontendSettings?.theme?.glassBlur, DEFAULT_GLASS_BLUR);
    syncDomAndAntTheme();
  };

  const setTheme = (t: AppTheme) => {
    currentTheme.value = t;
    applyTheme();
  };

  const changeLanguage = (lang: string) => {
    setLanguage(lang);
  };

  const getCurrentLanguage = () => {
    return getCurrentLang() ?? "en_us";
  };

  const setLogoImage = (url: string) => {
    if (url) {
      appConfig.logoImage = url;
    }
  };

  watch(isPreferredDark, () => {
    if (currentTheme.value === AppTheme.AUTO) {
      applyTheme();
    }
  });

  onMounted(async () => {
    try {
      const settingsConfig = await getSettingsConfig();
      if (settingsConfig?.theme?.logoImage) {
        setLogoImage(settingsConfig.theme.logoImage);
      }
    } catch (error) {
      console.error("Failed to load settings config:", error);
    }
  });

  return {
    appConfig,
    logoImage,
    hasBgImage,
    sidebarPosition,
    useSidebarLayout,
    appearance,
    derivedAppearance,
    previewAppearance,
    resetAppearance,
    setLogoImage,
    changeLanguage,
    getCurrentLanguage,
    isDarkTheme,
    initAppTheme,
    setTheme,
    setBackgroundImage,
    currentTheme,
    themeConfig: theme
  };
});
