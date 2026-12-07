import { describe, expect, it } from "vitest";
import { interpolate, normalizeLocale } from "../i18n";

describe("i18n helpers", () => {
  it("normalizes locale strings to lowercase dictionary keys", () => {
    expect(normalizeLocale("zh-TW")).toBe("zh_tw");
    expect(normalizeLocale("zh-CN")).toBe("zh_cn");
    expect(normalizeLocale("en-US")).toBe("en_us");
    expect(normalizeLocale("ja")).toBe("ja_jp");
    expect(normalizeLocale("unknown")).toBe("en_us");
  });

  it("interpolates both single-brace and double-brace placeholders", () => {
    expect(interpolate("Hello {name}!", { name: "Alex" })).toBe("Hello Alex!");
    expect(interpolate("Instance {{uuid}} failed", { uuid: "abc" })).toBe("Instance abc failed");
  });
});
