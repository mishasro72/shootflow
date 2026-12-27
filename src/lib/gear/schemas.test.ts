import { describe, expect, it } from "vitest";

import { kitItemSchema } from "./schemas";

describe("kitItemSchema", () => {
  it("tidies the name and turns an empty note into null", () => {
    expect(kitItemSchema.parse({ kind: "LENS", name: "  RF 85mm   F1.2 ", notes: "  " })).toEqual({
      kind: "LENS",
      name: "RF 85mm F1.2",
      notes: null,
    });
  });

  it("refuses an empty or too long name, a long note and an unknown kind", () => {
    expect(kitItemSchema.safeParse({ kind: "LENS", name: "   ", notes: null }).success).toBe(false);
    expect(kitItemSchema.safeParse({ kind: "LENS", name: "x".repeat(121), notes: null }).success).toBe(false);
    expect(kitItemSchema.safeParse({ kind: "LENS", name: "85mm", notes: "y".repeat(501) }).success).toBe(false);
    expect(kitItemSchema.safeParse({ kind: "DRONE", name: "Mavic", notes: null }).success).toBe(false);
  });
});
