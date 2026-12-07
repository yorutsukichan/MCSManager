import { describe, expect, it } from "vitest";
import {
  buildPhotoBackgroundCss,
  clampGlassBlur,
  clampSurfaceCover,
  computeGlassFills,
  deriveAppearancePalette,
  relativeLuminance
} from "../appearanceColors";

describe("appearanceColors (DESIGN.md §9)", () => {
  it("computes 40% coverage glass fills using 0.64 multiplier", () => {
    const fills = computeGlassFills("#f3f3f3", 40);
    expect(fills.canvasSoft).toBe("color-mix(in srgb, #f3f3f3 25.6%, transparent)");
    expect(fills.field).toBe("color-mix(in srgb, #f3f3f3 25.6%, transparent)");
    expect(fills.fieldStrong).toBe("color-mix(in srgb, #f3f3f3 35.2%, transparent)");
    expect(fills.blockSoft).toBe("color-mix(in srgb, #f3f3f3 17.92%, transparent)");
  });

  it("derives dense light/dark contrast ladder when glass mode is active", () => {
    const light = deriveAppearancePalette({ surfaceCover: 40, glassBlur: 10 }, false, true);
    expect(light.isGlass).toBe(true);
    expect(light.isDark).toBe(false);
    expect(light.vars["--text-muted"]).toBe("#414141");
    expect(light.vars["--text-faint"]).toBe("#626262");
    expect(light.vars["--hairline"]).toBe("#d6d6d6");
    expect(light.vars["--glass-blur"]).toBe("10px");

    const dark = deriveAppearancePalette({ surfaceCover: 40, glassBlur: 10 }, true, true);
    expect(dark.isDark).toBe(true);
    expect(dark.vars["--text-muted"]).toBe("#cacaca");
    expect(dark.vars["--hairline"]).toBe("#3a3a3a");
  });

  it("derives polarity from custom panel color luminance", () => {
    expect(relativeLuminance("#ffffff")).toBeCloseTo(1, 3);
    expect(relativeLuminance("#000000")).toBe(0);

    const forcedDark = deriveAppearancePalette({ panelColor: "#1a1a1a" }, false, false);
    expect(forcedDark.isDark).toBe(true);
    expect(forcedDark.colorScheme).toBe("dark");

    const forcedLight = deriveAppearancePalette({ panelColor: "#f0f0f0" }, true, false);
    expect(forcedLight.isDark).toBe(false);
    expect(forcedLight.colorScheme).toBe("light");
  });

  it("clamps surfaceCover and glassBlur to valid bounds", () => {
    expect(clampSurfaceCover(-10)).toBe(0);
    expect(clampSurfaceCover(150)).toBe(100);
    expect(clampGlassBlur(-5)).toBe(0);
    expect(clampGlassBlur(99)).toBe(32);
  });

  it("builds 78% canvas veil photo background CSS", () => {
    const css = buildPhotoBackgroundCss("/upload_files/bg.jpg", "#ffffff");
    expect(css).toContain("rgba(255, 255, 255, 0.78)");
    expect(css).toContain('url("/upload_files/bg.jpg")');
  });
});
