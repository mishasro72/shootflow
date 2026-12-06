"use client";

import { useLocale, useTranslations } from "next-intl";
import { useId, useState } from "react";

import { lightQuality, SHADOW_STYLE } from "@/lib/sun/hardness";
import type { SunStep } from "@/lib/sun/place-light";
import {
  compassPoint,
  LOW_SUN_DEGREES,
  PERSON_HEIGHT_M,
  shadowBearing,
  shadowLength,
  shadowOutline,
  type GroundPoint,
  type ShapePoint,
} from "@/lib/sun/track";

const FEET_PER_METRE = 3.28084;

/**
 * An obelisk turned 45° (corners to the north, east, south and west), so that from the
 * south two faces show: south-west and south-east. Metres: a base 0.35 m from the centre
 * to a corner, a shaft 2 m tall narrowing to 0.24 m, a pointed top at 2.4 m.
 */
const BASE = 0.35;
const TOP = 0.24;
const SHAFT = 2;
const TIP = 2.4;
const corners = (r: number, z: number) => ({
  n: { e: 0, n: r, z },
  e: { e: r, n: 0, z },
  s: { e: 0, n: -r, z },
  w: { e: -r, n: 0, z },
});
const FOOT = corners(BASE, 0);
const HEAD = corners(TOP, SHAFT);
const POINT: ShapePoint = { e: 0, n: 0, z: TIP };
const OBELISK: ShapePoint[] = [...Object.values(FOOT), ...Object.values(HEAD), POINT];

/**
 * The picture: a round patch of ground 5.2 m across in every direction, seen from the
 * south and a little above, so north is at the top and east on the right, like a map.
 * 13 px is one metre; the ground is squashed to half its height to look tilted, and
 * height goes straight up.
 */
const CX = 90;
const CY = 98;
const PX_PER_M = 13;
const TILT = 0.5;
const GROUND_M = 5.2;
const SHADOW_MAX_M = 5;
const SUN_LIFT_PX = 45;

/** "2.3 m" / "2,3 м", or feet in English: "7.6 ft". Whole units from 10 up. */
function formatLength(metres: number, locale: string): string {
  const feet = locale.startsWith("en");
  const value = feet ? metres * FEET_PER_METRE : metres;
  return new Intl.NumberFormat(locale, {
    style: "unit",
    unit: feet ? "foot" : "meter",
    unitDisplay: "short",
    maximumFractionDigits: value < 10 ? 1 : 0,
  }).format(value);
}

/** Where a point (metres east, north and up from the obelisk) lands in the picture. */
function onGround({ e, n, z = 0 }: GroundPoint & { z?: number }) {
  return { x: CX + e * PX_PER_M, y: CY - n * PX_PER_M * TILT - z * PX_PER_M };
}

const points = (list: ShapePoint[]) =>
  list
    .map(onGround)
    .map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`)
    .join(" ");

/** A face facing `bearing` is lit when the sun shines on it, a little when it grazes it. */
function faceTone(faceBearing: number, sunBearing: number): string {
  const facing = Math.cos(((faceBearing - sunBearing) * Math.PI) / 180);
  if (facing > 0.2) return "fill-stone-200";
  if (facing > -0.3) return "fill-stone-300";
  return "fill-stone-400";
}

/** The edge of the ground patch in the direction of a compass bearing. */
function rim(bearing: number): GroundPoint {
  const angle = (bearing * Math.PI) / 180;
  return { e: Math.sin(angle) * GROUND_M, n: Math.cos(angle) * GROUND_M };
}

/**
 * Where the sun stands and where shadows fall at a place, through the shoot day: an
 * obelisk and its shadow on a patch of ground, north up, as on the map. The positions are
 * worked out on the server; the slider only picks one of them, so nothing here depends on
 * the viewer's own clock or time zone.
 */
export function ShadowDial({ sun, openAt }: { sun: SunStep[]; openAt: number | null }) {
  const t = useTranslations("Board");
  const locale = useLocale();
  // A filter needs an id unique on the page (several place cards); keep it CSS-safe.
  const blurId = `shadow-blur-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [minute, setMinute] = useState(openAt ?? sun[0]?.minute ?? 0);

  const first = sun[0];
  if (!first) {
    return <p className="text-xs text-muted-foreground">{t("shadowNoSun")}</p>;
  }

  const last = sun.at(-1) ?? first;
  const stepMinutes = sun[1] ? sun[1].minute - first.minute : 15;
  const step = sun.find((s) => s.minute === minute) ?? first;
  const length = shadowLength(step.altitude, PERSON_HEIGHT_M);
  const toward = shadowBearing(step.bearing);
  const sunText = t("shadowSun", {
    from: t(`sunFrom.${compassPoint(step.bearing)}`),
    altitude: Math.round(step.altitude),
  });
  const ratio = length === null ? null : Math.round((length / PERSON_HEIGHT_M) * 10) / 10;
  const castText =
    step.altitude < LOW_SUN_DEGREES || length === null || ratio === null
      ? t("shadowCastLong", { direction: t(`shadowTo.${compassPoint(toward)}`) })
      : t("shadowCast", {
          direction: t(`shadowTo.${compassPoint(toward)}`),
          ratio,
          length: formatLength(length, locale),
        });

  // How hard the light is (clouds from the forecast, height of the sun) sets how dark and
  // how blurred the shadow is drawn; at golden hour the ground turns warm.
  const quality = lightQuality(step.altitude, step.cover);
  const style = SHADOW_STYLE[quality.level];
  const qualityText = t("lightQuality", {
    level: t(`lightLevel.${quality.level}`),
    reason:
      quality.reason === "clouds"
        ? t("lightReason.clouds", { value: step.cover ?? 0 })
        : t(`lightReason.${quality.reason}`),
  });
  const golden = step.altitude < 6;
  const shadow = points(
    shadowOutline(step.bearing, step.altitude, OBELISK, SHADOW_MAX_M).map((p) => ({ ...p, z: 0 })),
  );
  // The sun stands above the edge of the ground, higher the higher it is in the sky.
  const sunFoot = onGround(rim(step.bearing));
  const sunDot = { x: sunFoot.x, y: sunFoot.y - Math.sin((step.altitude * Math.PI) / 180) * SUN_LIFT_PX };
  // Seen from the south, a sun in the north is behind the obelisk, in the south in front.
  const sunBehind = Math.cos((step.bearing * Math.PI) / 180) > 0;
  const sunMark = (
    <g>
      <line
        x1={sunFoot.x}
        y1={sunFoot.y}
        x2={sunDot.x}
        y2={sunDot.y + 6}
        className="stroke-amber-600"
        strokeWidth="0.75"
        strokeDasharray="2 2"
      />
      <circle cx={sunDot.x} cy={sunDot.y} r="6" className="fill-amber-400 stroke-amber-600" strokeWidth="1" />
    </g>
  );
  const southWest = faceTone(225, step.bearing);
  const southEast = faceTone(135, step.bearing);

  return (
    <div className="flex flex-col gap-2 rounded-md bg-muted px-3 py-2 text-xs" data-testid="place-shadow">
      <p className="font-medium">{t("shadowTitle", { time: step.time })}</p>
      <svg
        viewBox="0 0 180 150"
        className="mx-auto h-auto w-full max-w-56"
        role="img"
        aria-label={`${sunText} ${castText} ${qualityText}`}
      >
        {style.blur > 0 && (
          <defs>
            <filter id={blurId} x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation={style.blur} />
            </filter>
          </defs>
        )}
        <ellipse
          cx={CX}
          cy={CY}
          rx={GROUND_M * PX_PER_M}
          ry={GROUND_M * PX_PER_M * TILT}
          className={golden ? "fill-amber-50 stroke-border dark:fill-amber-950" : "fill-background stroke-border"}
          strokeWidth="1"
        />
        <line
          x1={CX}
          y1={CY - GROUND_M * PX_PER_M * TILT}
          x2={CX}
          y2={CY + GROUND_M * PX_PER_M * TILT}
          className="stroke-border"
          strokeWidth="0.5"
        />
        <line
          x1={CX - GROUND_M * PX_PER_M}
          y1={CY}
          x2={CX + GROUND_M * PX_PER_M}
          y2={CY}
          className="stroke-border"
          strokeWidth="0.5"
        />
        <text
          x={CX}
          y={CY - GROUND_M * PX_PER_M * TILT - 5}
          textAnchor="middle"
          className="fill-muted-foreground text-[11px] font-medium"
        >
          {t("shadowNorth")}
        </text>
        {shadow && (
          <polygon
            points={shadow}
            className="fill-foreground"
            opacity={style.opacity}
            filter={style.blur > 0 ? `url(#${blurId})` : undefined}
          />
        )}
        {sunBehind && sunMark}
        <g className="stroke-stone-500" strokeWidth="0.5" strokeLinejoin="round">
          <polygon points={points([FOOT.w, FOOT.s, HEAD.s, HEAD.w])} className={southWest} />
          <polygon points={points([FOOT.s, FOOT.e, HEAD.e, HEAD.s])} className={southEast} />
          <polygon points={points([HEAD.w, HEAD.s, POINT])} className={southWest} />
          <polygon points={points([HEAD.s, HEAD.e, POINT])} className={southEast} />
        </g>
        {!sunBehind && sunMark}
      </svg>
      <div className="flex flex-col gap-1">
        <p>{sunText}</p>
        <p>{castText}</p>
        <p data-testid="light-quality">
          {qualityText}
          {step.cover === null && ` ${t("lightClearSky")}`}
        </p>
      </div>
      <label className="flex flex-col gap-1">
        <span className="text-muted-foreground">{t("shadowTime")}</span>
        <input
          type="range"
          min={first.minute}
          max={last.minute}
          step={stepMinutes}
          value={step.minute}
          aria-valuetext={step.time}
          onChange={(event) => setMinute(Number(event.target.value))}
          className="w-full accent-foreground"
        />
      </label>
      <p className="text-muted-foreground">{t("shadowNote")}</p>
    </div>
  );
}
