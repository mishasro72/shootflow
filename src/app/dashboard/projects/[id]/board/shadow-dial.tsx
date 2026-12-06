"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

import type { SunStep } from "@/lib/sun/place-light";
import {
  compassPoint,
  LOW_SUN_DEGREES,
  PERSON_HEIGHT_M,
  shadowBearing,
  shadowLength,
  shadowOutline,
  type GroundPoint,
} from "@/lib/sun/track";

const FEET_PER_METRE = 3.28084;

/** A person seen from above: shoulders 0.4 m wide, 0.2 m deep. */
const PERSON = { halfWidth: 0.2, halfDepth: 0.1, height: PERSON_HEIGHT_M };

/**
 * The picture: a round patch of ground 5.2 m across in every direction, seen from the
 * south and a little above, so north is at the top and east on the right, like a map.
 * 13 px is one metre; the ground is squashed to half its height to look tilted.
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

/** Where a point on the ground (metres east and north of the person) lands in the picture. */
function onGround({ e, n }: GroundPoint) {
  return { x: CX + e * PX_PER_M, y: CY - n * PX_PER_M * TILT };
}

/** The edge of the ground patch in the direction of a compass bearing. */
function rim(bearing: number): GroundPoint {
  const angle = (bearing * Math.PI) / 180;
  return { e: Math.sin(angle) * GROUND_M, n: Math.cos(angle) * GROUND_M };
}

/**
 * Where the sun stands and where a person's shadow falls at a place, through the shoot day.
 * North is up, as on the map. The positions are worked out on the server; the slider only
 * picks one of them, so nothing here depends on the viewer's own clock or time zone.
 */
export function ShadowDial({ sun, openAt }: { sun: SunStep[]; openAt: number | null }) {
  const t = useTranslations("Board");
  const locale = useLocale();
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
  const castText = t("shadowCast", {
    direction: t(`shadowTo.${compassPoint(toward)}`),
    length: step.altitude < LOW_SUN_DEGREES || length === null ? t("shadowVeryLong") : formatLength(length, locale),
  });

  const shadow = shadowOutline(step.bearing, step.altitude, PERSON, SHADOW_MAX_M)
    .map(onGround)
    .map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`)
    .join(" ");
  // The sun stands above the edge of the ground, higher the higher it is in the sky.
  const sunFoot = onGround(rim(step.bearing));
  const sunDot = { x: sunFoot.x, y: sunFoot.y - Math.sin((step.altitude * Math.PI) / 180) * SUN_LIFT_PX };
  // Seen from the south, a sun in the north is behind the person, in the south in front.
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
  const height = PERSON_HEIGHT_M * PX_PER_M;

  return (
    <div className="flex flex-col gap-2 rounded-md bg-muted px-3 py-2 text-xs" data-testid="place-shadow">
      <p className="font-medium">{t("shadowTitle", { time: step.time })}</p>
      <svg
        viewBox="0 0 180 150"
        className="mx-auto h-auto w-full max-w-56"
        role="img"
        aria-label={`${sunText} ${castText}`}
      >
        <ellipse
          cx={CX}
          cy={CY}
          rx={GROUND_M * PX_PER_M}
          ry={GROUND_M * PX_PER_M * TILT}
          className="fill-background stroke-border"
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
        {shadow && <polygon points={shadow} className="fill-foreground/30" />}
        {sunBehind && sunMark}
        <rect
          x={CX - PERSON.halfWidth * PX_PER_M}
          y={CY - height * 0.86}
          width={PERSON.halfWidth * 2 * PX_PER_M}
          height={height * 0.86}
          rx="2.5"
          className="fill-foreground/80"
        />
        <circle cx={CX} cy={CY - height * 0.93} r="2.4" className="fill-foreground/80" />
        {!sunBehind && sunMark}
      </svg>
      <div className="flex flex-col gap-1">
        <p>{sunText}</p>
        <p>{castText}</p>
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
