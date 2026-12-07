import { describe, expect, it } from "vitest";
import { computeThumbMetrics } from "../scrollbar";

describe("scrollbar thumb geometry (DESIGN.md §8.3)", () => {
  it("hides thumb when content fits inside viewport", () => {
    expect(computeThumbMetrics(400, 400, 0).visible).toBe(false);
  });

  it("floors thumb size at 28px and maps scroll offset proportionally", () => {
    const m = computeThumbMetrics(200, 5000, 2400);
    expect(m.visible).toBe(true);
    expect(m.size).toBe(28);
    expect(m.offset).toBeGreaterThan(0);
    expect(m.offset).toBeLessThanOrEqual(200 - 28);
  });
});
