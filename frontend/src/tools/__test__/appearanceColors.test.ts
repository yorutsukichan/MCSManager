import { describe, expect, it } from "vitest";
import {
  buildPhotoBackgroundCss,
  clampGlassBlur,
  clampSurfaceCover,
  computeGlassFills,
  deriveAppearancePalette,
  isValidHexColor,
  normalizeHexColor,
  relativeLuminance
} from "../appearanceColors";

describe("appearanceColors", () => {
  it("validates and normalizes #rrggbb hex strings", () => {
    expect(isValidHexColor("#FFFFFF")).toBe(true);
    expect(isValidHexColor(" #141414 ")).toBe(true);
    expect(isValidHexColor("#fff")).toBe(false);
    expect(isValidHexColor("url(javascript:alert(1))")).toBe(false);
    expect(normalizeHexColor(" #F3F3F3 ")).toBe("#f3f3f3");
    expect(normalizeHexColor("invalid")).toBe("");
  });

  it("clamps surfaceCover to [0, 100] and glassBlur to [0, 32]", () => {
    expect(clampSurfaceCover(-10)).toBe(0);
    expect(clampSurfaceCover(40.4)).toBe(40);
    expect(clampSurfaceCover(150)).toBe(100);
    expect(clampSurfaceCover(Number.NaN)).toBe(40);

    expect(clampGlassBlur(-1)).toBe(0);
    expect(clampGlassBlur(10)).toBe(10);
    expect(clampGlassBlur(99)).toBe(32);
    expect(clampGlassBlur(undefined)).toBe(10);
  });

  it("computes DESIGN.md §6.4 glass fill formulas at 40% coverage", () => {
    expect(computeGlassFills("#f3f3f3", 40)).toEqual({
      canvasSoft: "color-mix(in srgb, #f3f3f3 25.6%, transparent)",
      field: "color-mix(in srgb, #f3f3f3 25.6%, transparent)",
      fieldStrong: "color-mix(in srgb, #f3f3f3 35.2%, transparent)",
      blockSoft: "color-mix(in srgb, #f3f3f3 17.92%, transparent)"
    });
  });

  it("derives un-customised light and dark palettes matching DESIGN.md §2.1", () => {
    const light = deriveAppearancePalette({}, false, false);
    expect(light.isDark).toBe(false);
    expect(light.isGlass).toBe(false);
    expect(light.vars["--canvas"]).toBe("#ffffff");
    expect(light.vars["--surface-base"]).toBe("#f3f3f3");
    expect(light.vars["--field"]).toBe("#f0f0f0");
    expect(light.vars["--field-strong"]).toBe("#e4e4e4");
    expect(light.vars["--block-soft"]).toBe("#ececec");
    expect(light.vars["--hairline"]).toBe("#e0e0e0");
    expect(light.vars["--text-muted"]).toBe("#707070");
    expect(light.vars["--primary"]).toBe("#141414");
    expect(light.vars["--on-primary"]).toBe("#ffffff");

    const dark = deriveAppearancePalette({}, true, false);
    expect(dark.isDark).toBe(true);
    expect(dark.vars["--canvas"]).toBe("#141414");
    expect(dark.vars["--surface-base"]).toBe("#1e1e1e");
    expect(dark.vars["--field"]).toBe("#232323");
    expect(dark.vars["--field-strong"]).toBe("#2e2e2e");
    expect(dark.vars["--block-soft"]).toBe("#282828");
    expect(dark.vars["--hairline"]).toBe("#333333");
    expect(dark.vars["--text-muted"]).toBe("#a3a3a3");
    expect(dark.vars["--primary"]).toBe("#f5f5f5");
    expect(dark.vars["--on-primary"]).toBe("#141414");
  });

  it("derives denser contrast ladder and glass fills when a background photo is active", () => {
    const lightGlass = deriveAppearancePalette({ surfaceCover: 40, glassBlur: 10 }, false, true);
    expect(lightGlass.isGlass).toBe(true);
    expect(lightGlass.vars["--text-muted"]).toBe("#414141");
    expect(lightGlass.vars["--text-faint"]).toBe("#626262");
    expect(lightGlass.vars["--hairline"]).toBe("#d6d6d6");
    expect(lightGlass.vars["--hairline-soft"]).toBe("#eaeaea");
    expect(lightGlass.vars["--canvas-soft"]).toBe("color-mix(in srgb, #f3f3f3 25.6%, transparent)");
    expect(lightGlass.vars["--glass-blur"]).toBe("10px");

    const darkGlass = deriveAppearancePalette({ surfaceCover: 40, glassBlur: 10 }, true, true);
    expect(darkGlass.vars["--text-muted"]).toBe("#cacaca");
    expect(darkGlass.vars["--hairline"]).toBe("#3a3a3a");
    expect(darkGlass.vars["--canvas-soft"]).toBe("color-mix(in srgb, #1e1e1e 25.6%, transparent)");
  });

  it("overrides polarity from panel luminance (threshold 0.179) when custom colors are set", () => {
    expect(relativeLuminance("#141414")).toBeLessThan(0.179);
    expect(relativeLuminance("#f3f3f3")).toBeGreaterThan(0.179);

    const darkPanelInLightMode = deriveAppearancePalette({ panelColor: "#1a1a1a" }, false, false);
    expect(darkPanelInLightMode.isDark).toBe(true);
    expect(darkPanelInLightMode.colorScheme).toBe("dark");
    expect(darkPanelInLightMode.primary).toBe("#f5f5f5");
    expect(darkPanelInLightMode.onPrimary).toBe("#141414");

    const lightPanelInDarkMode = deriveAppearancePalette({ panelColor: "#f0f0f0" }, true, false);
    expect(lightPanelInDarkMode.isDark).toBe(false);
    expect(lightPanelInDarkMode.colorScheme).toBe("light");
    expect(lightPanelInDarkMode.primary).toBe("#141414");
    expect(lightPanelInDarkMode.onPrimary).toBe("#ffffff");
  });

  it("builds the 78% photo veil background CSS", () => {
    const css = buildPhotoBackgroundCss("/upload_files/bg.png", "#ffffff");
    expect(css).toContain("rgba(255, 255, 255, 0.78)");
    expect(css).toContain('url("/upload_files/bg.png")');
  });
});
