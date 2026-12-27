import { describe, expect, it } from "vitest";

import ru from "../../../messages/ru.json";

import { CATALOG, GEAR_KINDS, normalizeGearName, suggestionsFor, type GenericGearKey } from "./catalog";

const label = (key: GenericGearKey) => `«${key}»`;

describe("gear catalog", () => {
  it("has suggestions for every kind and no duplicates inside a kind", () => {
    for (const kind of GEAR_KINDS) {
      const names = suggestionsFor(kind, label);
      expect(names.length).toBeGreaterThan(0);
      expect(new Set(names).size).toBe(names.length);
    }
  });

  it("names every generic thing in the messages", () => {
    const messages = ru.GearCatalog as Record<string, string>;
    for (const entry of CATALOG) {
      if ("key" in entry) expect(messages[entry.key], entry.key).toBeTruthy();
    }
  });

  it("translates generic things and keeps product names as they are", () => {
    const others = suggestionsFor("OTHER", label);
    expect(others).toContain("«tripod»");
    expect(suggestionsFor("LENS", label)).toContain("Canon RF 85mm F1.2L USM");
  });

  it("leaves out what the studio already has, whatever the case and spaces", () => {
    const lenses = suggestionsFor("LENS", label, ["  canon rf 85mm   f1.2l usm "]);
    expect(lenses).not.toContain("Canon RF 85mm F1.2L USM");
    expect(lenses).toContain("Canon RF 50mm F1.2L USM");
  });

  it("normalises names for comparison", () => {
    expect(normalizeGearName("  RF 85mm   F1.2 ")).toBe("rf 85mm f1.2");
  });
});
