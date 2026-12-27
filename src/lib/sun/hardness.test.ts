import { describe, expect, it } from "vitest";

import { lightQuality, SHADOW_STYLE } from "./hardness";

describe("lightQuality", () => {
  it("goes by the height of the sun under a clear sky", () => {
    expect(lightQuality(45, 0)).toEqual({ level: "hard", reason: "highSun" });
    expect(lightQuality(15, 5)).toEqual({ level: "medium", reason: "midSun" });
    expect(lightQuality(3, 0)).toEqual({ level: "soft", reason: "lowSun" });
  });

  it("assumes a clear sky when the cloud cover is unknown", () => {
    expect(lightQuality(45, null)).toEqual({ level: "hard", reason: "highSun" });
  });

  it("lets clouds soften the light", () => {
    expect(lightQuality(45, 40)).toEqual({ level: "medium", reason: "clouds" });
    expect(lightQuality(15, 40)).toEqual({ level: "medium", reason: "midSun" });
    expect(lightQuality(45, 70)).toEqual({ level: "soft", reason: "clouds" });
    expect(lightQuality(45, 95)).toEqual({ level: "flat", reason: "clouds" });
  });

  it("draws softer light as paler, blurrier shadows", () => {
    expect(SHADOW_STYLE.hard.opacity).toBeGreaterThan(SHADOW_STYLE.soft.opacity);
    expect(SHADOW_STYLE.flat.blur).toBeGreaterThan(SHADOW_STYLE.medium.blur);
  });
});
