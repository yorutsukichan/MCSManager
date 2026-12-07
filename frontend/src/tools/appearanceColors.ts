export interface AppearanceSettings {
  pageColor?: string;
  panelColor?: string;
  surfaceCover?: number;
  glassBlur?: number;
}

export interface DerivedAppearance {
  isDark: boolean;
  colorScheme: "light" | "dark";
  isGlass: boolean;
  isCustomized: boolean;
  canvas: string;
  surfaceBase: string;
  primary: string;
  onPrimary: string;
  danger: string;
  ink: string;
  textMuted: string;
  hairline: string;
  hairlineSoft: string;
  surfaceCover: number;
  glassBlur: number;
  vars: Record<string, string>;
}

export const DEFAULT_SURFACE_COVER = 40;
export const DEFAULT_GLASS_BLUR = 10;
export const MIN_SURFACE_COVER = 0;
export const MAX_SURFACE_COVER = 100;
export const MIN_GLASS_BLUR = 0;
export const MAX_GLASS_BLUR = 32;
export const LUMINANCE_THRESHOLD = 0.179;

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export function isValidHexColor(value: unknown): value is string {
  return typeof value === "string" && HEX_COLOR_RE.test(value.trim());
}

export function normalizeHexColor(value: unknown): string {
  return isValidHexColor(value) ? value.trim().toLowerCase() : "";
}

export function clampSurfaceCover(value: unknown, fallback = DEFAULT_SURFACE_COVER): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(MAX_SURFACE_COVER, Math.max(MIN_SURFACE_COVER, Math.round(n)));
}

export function clampGlassBlur(value: unknown, fallback = DEFAULT_GLASS_BLUR): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(MAX_GLASS_BLUR, Math.max(MIN_GLASS_BLUR, Math.round(n)));
}

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return [r, g, b];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clampByte = (v: number) => Math.min(255, Math.max(0, Math.round(v)));
  return (
    "#" +
    [clampByte(r), clampByte(g), clampByte(b)]
      .map((c) => c.toString(16).padStart(2, "0"))
      .join("")
  );
}

export function mixHex(baseHex: string, targetHex: string, targetWeight: number): string {
  const [r1, g1, b1] = hexToRgb(baseHex);
  const [r2, g2, b2] = hexToRgb(targetHex);
  const w = Math.min(1, Math.max(0, targetWeight));
  return rgbToHex(r1 + (r2 - r1) * w, g1 + (g2 - g1) * w, b1 + (b2 - b1) * w);
}

/** WCAG 2.x relative luminance for an sRGB #rrggbb hex string (0 = black, 1 = white). */
export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((channel) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function formatPct(value: number): string {
  return `${Number(value.toFixed(2))}%`;
}

export function computeGlassFills(panelHex: string, cover: number) {
  const c = clampSurfaceCover(cover);
  const panelPct = c * 0.64;
  const fieldPct = Math.max(30, c) * 0.64;
  const fieldStrongPct = Math.min(100, c + 15) * 0.64;
  const blockSoftPct = Math.max(20, c - 12) * 0.64;
  return {
    canvasSoft: `color-mix(in srgb, ${panelHex} ${formatPct(panelPct)}, transparent)`,
    field: `color-mix(in srgb, ${panelHex} ${formatPct(fieldPct)}, transparent)`,
    fieldStrong: `color-mix(in srgb, ${panelHex} ${formatPct(fieldStrongPct)}, transparent)`,
    blockSoft: `color-mix(in srgb, ${panelHex} ${formatPct(blockSoftPct)}, transparent)`
  };
}

/** Build the DESIGN.md §9.3 layered background image CSS with 78% canvas photo veil and radial ink washes. */
export function buildPhotoBackgroundCss(url: string, canvasHex: string): string {
  const [r, g, b] = hexToRgb(isValidHexColor(canvasHex) ? canvasHex : "#ffffff");
  const veil = `rgba(${r}, ${g}, ${b}, 0.78)`;
  return [
    "radial-gradient(circle at 12% 10%, rgba(20, 20, 20, 0.07), transparent 45%)",
    "radial-gradient(circle at 88% 90%, rgba(20, 20, 20, 0.06), transparent 45%)",
    `linear-gradient(${veil}, ${veil})`,
    `url(${JSON.stringify(url)})`
  ].join(", ");
}

/**
 * Derive the complete DESIGN.md palette from optional custom page/panel colors,
 * background-photo state, fill coverage, and backdrop blur.
 */
export function deriveAppearancePalette(
  settings: AppearanceSettings,
  isDarkFallback: boolean,
  hasBgImage: boolean
): DerivedAppearance {
  const customPage = normalizeHexColor(settings.pageColor);
  const customPanel = normalizeHexColor(settings.panelColor);
  const surfaceCover = clampSurfaceCover(settings.surfaceCover, DEFAULT_SURFACE_COVER);
  const glassBlur = clampGlassBlur(settings.glassBlur, DEFAULT_GLASS_BLUR);
  const hasCustomColor = Boolean(customPage || customPanel);

  // When a custom panel or page color is provided, derive polarity from its luminance (DESIGN.md §9.2).
  const polaritySource = customPanel || customPage;
  const isDark = polaritySource
    ? relativeLuminance(polaritySource) < LUMINANCE_THRESHOLD
    : isDarkFallback;
  const colorScheme: "light" | "dark" = isDark ? "dark" : "light";

  const defaultCanvas = isDark ? "#141414" : "#ffffff";
  const defaultSurface = isDark ? "#1e1e1e" : "#f3f3f3";
  const canvas = customPage || defaultCanvas;
  const surfaceBase = customPanel || defaultSurface;

  const isGlass = hasBgImage;
  const useDenseLadder = hasCustomColor || isGlass;

  const ink = isDark ? "#f5f5f5" : "#141414";
  const primary = ink;
  const onPrimary = isDark ? "#141414" : "#ffffff";
  const danger = isDark ? "#e5726a" : "#b3261e";

  let inkSoft: string;
  let textMuted: string;
  let textFaint: string;
  let hairline: string;
  let hairlineSoft: string;

  if (useDenseLadder) {
    // DESIGN.md §9.2 denser contrast ladder for custom/translucent surfaces
    inkSoft = isDark ? "#dbdbdb" : "#2f2f2f";
    textMuted = isDark ? "#cacaca" : "#414141";
    textFaint = isDark ? "#aaaaaa" : "#626262";
    if (!customPanel || customPanel === defaultSurface) {
      hairline = isDark ? "#3a3a3a" : "#d6d6d6";
      hairlineSoft = isDark ? "#272727" : "#eaeaea";
    } else {
      hairline = mixHex(surfaceBase, ink, isDark ? 0.14 : 0.13);
      hairlineSoft = mixHex(surfaceBase, ink, isDark ? 0.06 : 0.05);
    }
  } else {
    // DESIGN.md §2.1 un-customised theme ladder
    inkSoft = isDark ? "#e6e6e6" : "#262626";
    textMuted = isDark ? "#a3a3a3" : "#707070";
    textFaint = isDark ? "#6f6f6f" : "#adadad";
    hairline = isDark ? "#333333" : "#e0e0e0";
    hairlineSoft = isDark ? "#232323" : "#f0f0f0";
  }

  let canvasSoft: string;
  let field: string;
  let fieldStrong: string;
  let blockSoft: string;

  if (isGlass) {
    const glassFills = computeGlassFills(surfaceBase, surfaceCover);
    canvasSoft = glassFills.canvasSoft;
    field = glassFills.field;
    fieldStrong = glassFills.fieldStrong;
    blockSoft = glassFills.blockSoft;
  } else if (customPanel && customPanel !== defaultSurface) {
    canvasSoft = surfaceBase;
    field = mixHex(surfaceBase, ink, isDark ? 0.04 : 0.02);
    fieldStrong = mixHex(surfaceBase, ink, isDark ? 0.1 : 0.07);
    blockSoft = mixHex(surfaceBase, ink, isDark ? 0.07 : 0.04);
  } else {
    canvasSoft = surfaceBase;
    field = isDark ? "#232323" : "#f0f0f0";
    fieldStrong = isDark ? "#2e2e2e" : "#e4e4e4";
    blockSoft = isDark ? "#282828" : "#ececec";
  }

  const vars: Record<string, string> = {
    "--canvas": canvas,
    "--surface-base": surfaceBase,
    "--canvas-soft": canvasSoft,
    "--field": field,
    "--field-strong": fieldStrong,
    "--block-soft": blockSoft,
    "--hairline": hairline,
    "--hairline-soft": hairlineSoft,
    "--ink": ink,
    "--ink-soft": inkSoft,
    "--text-muted": textMuted,
    "--text-faint": textFaint,
    "--primary": primary,
    "--on-primary": onPrimary,
    "--danger": danger,
    "--surface-cover": `${surfaceCover}%`,
    "--glass-blur": `${glassBlur}px`
  };

  return {
    isDark,
    colorScheme,
    isGlass,
    isCustomized: hasCustomColor,
    canvas,
    surfaceBase,
    primary,
    onPrimary,
    danger,
    ink,
    textMuted,
    hairline,
    hairlineSoft,
    surfaceCover,
    glassBlur,
    vars
  };
}
