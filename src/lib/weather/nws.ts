import { z } from "zod";

/**
 * The US National Weather Service (api.weather.gov): free, open data, no key, US only.
 * Two requests: /points/{lat},{lon} tells which forecast grid a place is on, and that
 * grid's raw data (forecastGridData) has hourly layers for the next seven days. Here is
 * only the reading of those answers; the requests are in fetch-weather.ts.
 */

/** How far ahead NWS forecasts: seven days. */
export const FORECAST_DAYS = 7;

export const pointsSchema = z.object({
  properties: z.object({ forecastGridData: z.url() }),
});

const layerSchema = z.object({
  uom: z.string().optional(),
  values: z.array(z.object({ validTime: z.string(), value: z.number().nullable() })),
});

export const gridSchema = z.object({
  properties: z.object({
    skyCover: layerSchema,
    temperature: layerSchema,
    probabilityOfPrecipitation: layerSchema,
  }),
});

export type Layer = z.infer<typeof layerSchema>;
export type Grid = z.infer<typeof gridSchema>["properties"];

/**
 * "2026-12-06T18:00:00+00:00/PT3H" → the moment it starts and the one it ends: every
 * value in a grid layer holds for such an interval. Null for a form we do not know.
 */
export function parseValidTime(validTime: string): { start: Date; end: Date } | null {
  const [from, duration] = validTime.split("/");
  const start = new Date(from ?? "");
  const match = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?$/.exec(duration ?? "");
  if (Number.isNaN(start.getTime()) || !match || duration === "P" || duration === "PT") return null;
  const [, days = "0", hours = "0", minutes = "0"] = match;
  const ms = ((Number(days) * 24 + Number(hours)) * 60 + Number(minutes)) * 60_000;
  return { start, end: new Date(start.getTime() + ms) };
}

/** The value of a layer at a moment, or null when the layer says nothing about it. */
export function valueAt(layer: Layer, at: Date): number | null {
  for (const { validTime, value } of layer.values) {
    const span = parseValidTime(validTime);
    if (span && span.start <= at && at < span.end) return value;
  }
  return null;
}

/** A grid temperature in °C (NWS sends °C, but the unit is part of the answer). */
export function temperatureC(layer: Layer, at: Date): number | null {
  const value = valueAt(layer, at);
  if (value === null) return null;
  return layer.uom === "wmoUnit:degF" ? ((value - 32) * 5) / 9 : value;
}

export type Sky = "clear" | "mostlyClear" | "partly" | "mostlyCloudy" | "overcast";

/** Cloud cover in words, by the bands NWS itself uses for its forecasts. */
export function skyOf(cover: number): Sky {
  if (cover <= 10) return "clear";
  if (cover <= 30) return "mostlyClear";
  if (cover <= 60) return "partly";
  if (cover <= 87) return "mostlyCloudy";
  return "overcast";
}

/** Whether a moment is already past, within the forecast or still too far ahead. */
export function forecastWindow(at: Date, now: Date): "past" | "within" | "later" {
  if (at.getTime() < now.getTime() - 60 * 60_000) return "past";
  if (at.getTime() > now.getTime() + FORECAST_DAYS * 24 * 60 * 60_000) return "later";
  return "within";
}

/** What a place card or the project overview shows about the weather at the shoot. */
export type WeatherView =
  | { kind: "ok"; cover: number; temperatureC: number | null; rain: number | null }
  | { kind: "later" }
  | { kind: "outside" }
  | { kind: "unavailable" };

/** The weather at a moment from a grid, or "unavailable" when the grid does not reach it. */
export function weatherFrom(grid: Grid, at: Date): WeatherView {
  const cover = valueAt(grid.skyCover, at);
  if (cover === null) return { kind: "unavailable" };
  return {
    kind: "ok",
    cover,
    temperatureC: temperatureC(grid.temperature, at),
    rain: valueAt(grid.probabilityOfPrecipitation, at),
  };
}
