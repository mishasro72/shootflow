/**
 * How hard the light is, as a photographer would put it: hard light gives dark shadows
 * with crisp edges, soft light pale shadows with blurred ones. An estimate, not a light
 * meter: clouds matter most (an overcast sky is one big softbox), then the height of the
 * sun (a low sun shines through more air, so more of its light is scattered).
 */
export type LightLevel = "hard" | "medium" | "soft" | "flat";
export type LightReason = "highSun" | "midSun" | "lowSun" | "clouds";

export function lightQuality(altitude: number, cover: number | null): { level: LightLevel; reason: LightReason } {
  if (cover !== null && cover >= 88) return { level: "flat", reason: "clouds" };
  if (cover !== null && cover >= 60) return { level: "soft", reason: "clouds" };
  const bySun: { level: LightLevel; reason: LightReason } =
    altitude >= 30
      ? { level: "hard", reason: "highSun" }
      : altitude >= 6
        ? { level: "medium", reason: "midSun" }
        : { level: "soft", reason: "lowSun" };
  // Scattered clouds take the edge off a high sun.
  if (cover !== null && cover >= 30 && bySun.level === "hard") return { level: "medium", reason: "clouds" };
  return bySun;
}

/** How the shadow is drawn for each level: its darkness and the blur of its edge, in px. */
export const SHADOW_STYLE: Record<LightLevel, { opacity: number; blur: number }> = {
  hard: { opacity: 0.38, blur: 0 },
  medium: { opacity: 0.3, blur: 0.8 },
  soft: { opacity: 0.2, blur: 1.8 },
  flat: { opacity: 0.1, blur: 2.6 },
};
