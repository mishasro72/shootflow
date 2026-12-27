/**
 * Suggestions for "My kit": popular cameras, lenses, lights, modifiers and the small things
 * a portrait shoot needs. Brand products keep their real names (the same in every language);
 * generic things are message keys under `GearCatalog`, so they are offered in the
 * photographer's language. It is only a hint list: anything can still be typed by hand.
 */

export const GEAR_KINDS = ["LENS", "CAMERA", "LIGHT", "MODIFIER", "OTHER"] as const;
export type GearKind = (typeof GEAR_KINDS)[number];

/** A product name, or the key of a generic thing in the `GearCatalog` messages. */
export type CatalogEntry = { kind: GearKind; name: string } | { kind: GearKind; key: GenericGearKey };

const GENERIC = {
  LIGHT: ["speedlight", "continuousLed", "ledPanel", "ringLight", "triggerTransmitter"],
  MODIFIER: [
    "octabox90",
    "octabox120",
    "stripbox",
    "softboxSquare",
    "beautyDish",
    "umbrellaWhite",
    "umbrellaShoot",
    "umbrellaParabolic",
    "reflector5in1",
    "reflectorWhite",
    "diffusionScrim",
    "vFlat",
    "honeycombGrid",
    "snoot",
    "gels",
  ],
  OTHER: [
    "lightStand",
    "cStand",
    "boomArm",
    "tripod",
    "monopod",
    "sandbags",
    "spareBatteries",
    "batteryCharger",
    "memoryCards",
    "remoteShutter",
    "tetherCable",
    "laptop",
    "extensionCord",
    "clamps",
    "gaffTape",
    "steamer",
    "fan",
    "backdrop",
    "stepLadder",
    "lensCloth",
  ],
} as const;

export type GenericGearKey = (typeof GENERIC)[keyof typeof GENERIC][number];

const PRODUCTS: Record<GearKind, readonly string[]> = {
  LENS: [
    // Canon RF
    "Canon RF 15-35mm F2.8L IS USM",
    "Canon RF 24-70mm F2.8L IS USM",
    "Canon RF 28-70mm F2L USM",
    "Canon RF 70-200mm F2.8L IS USM",
    "Canon RF 24-105mm F4L IS USM",
    "Canon RF 16mm F2.8 STM",
    "Canon RF 28mm F2.8 STM",
    "Canon RF 35mm F1.8 Macro IS STM",
    "Canon RF 50mm F1.2L USM",
    "Canon RF 50mm F1.8 STM",
    "Canon RF 85mm F1.2L USM",
    "Canon RF 85mm F2 Macro IS STM",
    "Canon RF 100mm F2.8L Macro IS USM",
    "Canon RF 135mm F1.8L IS USM",
    // Canon EF
    "Canon EF 24-70mm f/2.8L II USM",
    "Canon EF 70-200mm f/2.8L IS III USM",
    "Canon EF 35mm f/1.4L II USM",
    "Canon EF 50mm f/1.2L USM",
    "Canon EF 50mm f/1.4 USM",
    "Canon EF 50mm f/1.8 STM",
    "Canon EF 85mm f/1.2L II USM",
    "Canon EF 85mm f/1.4L IS USM",
    "Canon EF 85mm f/1.8 USM",
    "Canon EF 100mm f/2.8L Macro IS USM",
    "Canon EF 135mm f/2L USM",
    // Sony E
    "Sony FE 16-35mm F2.8 GM II",
    "Sony FE 24-70mm F2.8 GM II",
    "Sony FE 70-200mm F2.8 GM OSS II",
    "Sony FE 35mm F1.4 GM",
    "Sony FE 50mm F1.2 GM",
    "Sony FE 50mm F1.4 GM",
    "Sony FE 50mm F1.8",
    "Sony FE 85mm F1.4 GM II",
    "Sony FE 85mm F1.8",
    "Sony FE 90mm F2.8 Macro G OSS",
    "Sony FE 135mm F1.8 GM",
    // Nikon Z
    "Nikon NIKKOR Z 14-24mm f/2.8 S",
    "Nikon NIKKOR Z 24-70mm f/2.8 S",
    "Nikon NIKKOR Z 70-200mm f/2.8 VR S",
    "Nikon NIKKOR Z 35mm f/1.8 S",
    "Nikon NIKKOR Z 50mm f/1.2 S",
    "Nikon NIKKOR Z 50mm f/1.8 S",
    "Nikon NIKKOR Z 85mm f/1.2 S",
    "Nikon NIKKOR Z 85mm f/1.8 S",
    "Nikon NIKKOR Z MC 105mm f/2.8 VR S",
    "Nikon NIKKOR Z 135mm f/1.8 S Plena",
    // Fujifilm X and GF
    "Fujifilm XF 16-55mm F2.8 R LM WR",
    "Fujifilm XF 50-140mm F2.8 R LM OIS WR",
    "Fujifilm XF 18mm F1.4 R LM WR",
    "Fujifilm XF 23mm F1.4 R LM WR",
    "Fujifilm XF 33mm F1.4 R LM WR",
    "Fujifilm XF 35mm F2 R WR",
    "Fujifilm XF 56mm F1.2 R WR",
    "Fujifilm XF 90mm F2 R LM WR",
    "Fujifilm GF 80mm F1.7 R WR",
    "Fujifilm GF 110mm F2 R LM WR",
  ],
  CAMERA: [
    "Canon EOS R1",
    "Canon EOS R3",
    "Canon EOS R5",
    "Canon EOS R5 Mark II",
    "Canon EOS R6",
    "Canon EOS R6 Mark II",
    "Canon EOS R8",
    "Canon EOS 5D Mark IV",
    "Canon EOS 6D Mark II",
    "Sony Alpha 1",
    "Sony Alpha 7 IV",
    "Sony Alpha 7C II",
    "Sony Alpha 7R V",
    "Sony Alpha 7S III",
    "Sony Alpha 9 III",
    "Nikon Z5",
    "Nikon Z6III",
    "Nikon Z7II",
    "Nikon Z8",
    "Nikon Z9",
    "Nikon Zf",
    "Fujifilm X-T5",
    "Fujifilm X-T50",
    "Fujifilm X-H2",
    "Fujifilm X-S20",
    "Fujifilm X100VI",
    "Fujifilm GFX100S II",
    "Fujifilm GFX100 II",
  ],
  LIGHT: [
    "Godox AD200Pro",
    "Godox AD300Pro",
    "Godox AD400Pro",
    "Godox AD600Pro II",
    "Godox V1",
    "Godox V860III",
    "Godox TT685II",
    "Godox X2T",
    "Godox XPro II",
    "Godox ML60 II Bi",
    "Profoto A10",
    "Profoto A2",
    "Profoto B10X",
    "Profoto B10X Plus",
    "Profoto D2",
    "Profoto Connect Pro",
  ],
  MODIFIER: [],
  OTHER: [],
};

/** Every suggestion, products first, in a stable order. */
export const CATALOG: readonly CatalogEntry[] = GEAR_KINDS.flatMap((kind) => [
  ...PRODUCTS[kind].map((name): CatalogEntry => ({ kind, name })),
  ...((GENERIC as Partial<Record<GearKind, readonly GenericGearKey[]>>)[kind] ?? []).map(
    (key): CatalogEntry => ({ kind, key }),
  ),
]);

/**
 * The suggestions for one kind as plain names, translated with `label` (the `GearCatalog`
 * messages), without the ones the studio already has (compared without case and extra spaces).
 */
export function suggestionsFor(
  kind: GearKind,
  label: (key: GenericGearKey) => string,
  owned: readonly string[] = [],
): string[] {
  const have = new Set(owned.map(normalizeGearName));
  const names = CATALOG.filter((entry) => entry.kind === kind).map((entry) =>
    "name" in entry ? entry.name : label(entry.key),
  );
  return [...new Set(names)].filter((name) => !have.has(normalizeGearName(name)));
}

/** "  RF 85mm   F1.2 " and "rf 85mm f1.2" are the same thing in the kit. */
export function normalizeGearName(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}
