import "server-only";

import { getEnv } from "@/lib/env";

import { forecastWindow, gridSchema, pointsSchema, weatherFrom, type Grid, type WeatherView } from "./nws";

const API = "https://api.weather.gov";

/** NWS asks every app to name itself and say how to reach it. */
function userAgent(): string {
  return `ShootFlow (${getEnv().NEXT_PUBLIC_APP_URL})`;
}

/**
 * A GET to api.weather.gov, kept in Next's data cache for `revalidate` seconds so that
 * every board and overview of the same place does not ask again. Null when it fails or
 * takes longer than 5 s: the weather is a nice extra, never a reason to slow a page.
 */
async function getJson(url: string, revalidate: number): Promise<{ status: number; body: unknown } | null> {
  try {
    const response = await fetch(url, {
      headers: { "User-Agent": userAgent(), Accept: "application/geo+json" },
      next: { revalidate },
      signal: AbortSignal.timeout(5000),
    });
    return { status: response.status, body: response.ok ? await response.json() : null };
  } catch {
    return null;
  }
}

/**
 * The forecast grid of a place: "outside" when NWS does not cover it (outside the US), null
 * when it could not be read now. The grid of a point rarely changes, so /points is kept a
 * day; the forecast itself an hour.
 */
export async function loadGrid(lat: number, lng: number): Promise<Grid | "outside" | null> {
  const points = await getJson(`${API}/points/${lat.toFixed(4)},${lng.toFixed(4)}`, 24 * 60 * 60);
  if (!points) return null;
  if (points.status === 404) return "outside";
  const parsedPoints = pointsSchema.safeParse(points.body);
  if (!parsedPoints.success) return null;

  // Only follow the grid address to NWS itself.
  const gridUrl = new URL(parsedPoints.data.properties.forecastGridData);
  if (gridUrl.origin !== API) return null;
  const grid = await getJson(gridUrl.toString(), 60 * 60);
  const parsedGrid = gridSchema.safeParse(grid?.body);
  return parsedGrid.success ? parsedGrid.data.properties : null;
}

/**
 * The weather at the shoot for a place, or null when there is nothing to show (the
 * shoot is over). A shoot more than seven days ahead is not looked up at all.
 */
export async function shootWeather(
  lat: number,
  lng: number,
  at: Date,
  now: Date = new Date(),
): Promise<{ view: WeatherView; grid: Grid | null } | null> {
  const window = forecastWindow(at, now);
  if (window === "past") return null;
  if (window === "later") return { view: { kind: "later" }, grid: null };
  const grid = await loadGrid(lat, lng);
  if (grid === "outside") return { view: { kind: "outside" }, grid: null };
  if (!grid) return { view: { kind: "unavailable" }, grid: null };
  return { view: weatherFrom(grid, at), grid };
}
