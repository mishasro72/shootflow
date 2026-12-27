import { describe, expect, it } from "vitest";

import {
  forecastWindow,
  gridSchema,
  parseValidTime,
  pointsSchema,
  skyOf,
  temperatureC,
  valueAt,
  weatherFrom,
} from "./nws";

// A trimmed answer of /gridpoints/RAH/…: three layers, as NWS sends them.
const grid = gridSchema.parse({
  properties: {
    skyCover: {
      uom: "wmoUnit:percent",
      values: [
        { validTime: "2026-12-07T15:00:00+00:00/PT2H", value: 20 },
        { validTime: "2026-12-07T17:00:00+00:00/PT1H", value: 75 },
        { validTime: "2026-12-07T18:00:00+00:00/P1DT2H", value: 100 },
      ],
    },
    temperature: {
      uom: "wmoUnit:degC",
      values: [{ validTime: "2026-12-07T15:00:00+00:00/PT6H", value: 12.2 }],
    },
    probabilityOfPrecipitation: {
      uom: "wmoUnit:percent",
      values: [{ validTime: "2026-12-07T15:00:00+00:00/PT3H", value: null }],
    },
    // Many more layers come in the real answer; the schema keeps only these three.
    windSpeed: { uom: "wmoUnit:km_h-1", values: [] },
  },
}).properties;

describe("parseValidTime", () => {
  it("reads the start and the length of an interval", () => {
    expect(parseValidTime("2026-12-07T15:00:00+00:00/PT2H")).toEqual({
      start: new Date("2026-12-07T15:00:00Z"),
      end: new Date("2026-12-07T17:00:00Z"),
    });
    expect(parseValidTime("2026-12-07T18:00:00+00:00/P1DT2H")?.end).toEqual(new Date("2026-12-08T20:00:00Z"));
    expect(parseValidTime("2026-12-07T18:00:00+00:00/PT30M")?.end).toEqual(new Date("2026-12-07T18:30:00Z"));
  });

  it("refuses what it does not understand", () => {
    expect(parseValidTime("2026-12-07T18:00:00+00:00")).toBeNull();
    expect(parseValidTime("soon/PT1H")).toBeNull();
    expect(parseValidTime("2026-12-07T18:00:00+00:00/PT")).toBeNull();
  });
});

describe("valueAt", () => {
  it("finds the interval a moment falls into; the end is not included", () => {
    expect(valueAt(grid.skyCover, new Date("2026-12-07T15:00:00Z"))).toBe(20);
    expect(valueAt(grid.skyCover, new Date("2026-12-07T16:59:00Z"))).toBe(20);
    expect(valueAt(grid.skyCover, new Date("2026-12-07T17:00:00Z"))).toBe(75);
    expect(valueAt(grid.skyCover, new Date("2026-12-08T19:00:00Z"))).toBe(100);
  });

  it("is null outside the layer and where NWS left the value empty", () => {
    expect(valueAt(grid.skyCover, new Date("2026-12-07T14:59:00Z"))).toBeNull();
    expect(valueAt(grid.probabilityOfPrecipitation, new Date("2026-12-07T16:00:00Z"))).toBeNull();
  });

  it("converts °F to °C if a grid ever sends °F", () => {
    const fahrenheit = { uom: "wmoUnit:degF", values: [{ validTime: "2026-12-07T15:00:00+00:00/PT1H", value: 50 }] };
    expect(temperatureC(fahrenheit, new Date("2026-12-07T15:30:00Z"))).toBeCloseTo(10, 5);
  });
});

describe("skyOf", () => {
  it("names cloud cover by the NWS bands", () => {
    expect(skyOf(0)).toBe("clear");
    expect(skyOf(25)).toBe("mostlyClear");
    expect(skyOf(50)).toBe("partly");
    expect(skyOf(75)).toBe("mostlyCloudy");
    expect(skyOf(95)).toBe("overcast");
  });
});

describe("forecastWindow", () => {
  const now = new Date("2026-12-06T12:00:00Z");

  it("is within seven days, later after that, past before now", () => {
    expect(forecastWindow(new Date("2026-12-07T15:00:00Z"), now)).toBe("within");
    expect(forecastWindow(new Date("2026-12-13T11:00:00Z"), now)).toBe("within");
    expect(forecastWindow(new Date("2026-12-14T15:00:00Z"), now)).toBe("later");
    expect(forecastWindow(new Date("2026-11-14T17:00:00Z"), now)).toBe("past");
  });
});

describe("weatherFrom", () => {
  it("gathers cover, temperature and rain at the shoot", () => {
    expect(weatherFrom(grid, new Date("2026-12-07T16:00:00Z"))).toEqual({
      kind: "ok",
      cover: 20,
      temperatureC: 12.2,
      rain: null,
    });
  });

  it("is unavailable where the grid has no cloud cover", () => {
    expect(weatherFrom(grid, new Date("2026-12-10T16:00:00Z"))).toEqual({ kind: "unavailable" });
  });
});

describe("pointsSchema", () => {
  it("takes the grid address from /points", () => {
    const points = pointsSchema.parse({
      properties: { forecastGridData: "https://api.weather.gov/gridpoints/RAH/73,57", gridId: "RAH" },
    });
    expect(points.properties.forecastGridData).toBe("https://api.weather.gov/gridpoints/RAH/73,57");
  });
});
