import { CloudSun } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { skyOf, type WeatherView } from "@/lib/weather/nws";

/** "54 °F" in English (the app is used in the US), "12 °C" in Russian. */
function formatTemperature(celsius: number, locale: string): string {
  const fahrenheit = locale.startsWith("en");
  return new Intl.NumberFormat(locale, {
    style: "unit",
    unit: fahrenheit ? "fahrenheit" : "celsius",
    maximumFractionDigits: 0,
  }).format(fahrenheit ? (celsius * 9) / 5 + 32 : celsius);
}

/** "20 %" / "20%", as each language writes it. */
const formatPercent = (value: number, locale: string) =>
  new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }).format(value / 100);

/**
 * The weather at the shoot: temperature, sky in words, cloud cover and the chance of
 * rain, or a plain line saying why there is none (too far ahead, outside the US, the
 * forecast could not be read). Works both on the server (project overview) and inside
 * a client component (place cards on the board).
 */
export function WeatherInfo({ view, time }: { view: WeatherView; time: string | null }) {
  const t = useTranslations("Weather");
  const locale = useLocale();

  if (view.kind !== "ok") {
    return (
      <p className="flex items-start gap-1.5 text-xs text-muted-foreground" data-testid="weather">
        <CloudSun className="mt-px size-3.5 shrink-0" aria-hidden />
        {t(view.kind)}
      </p>
    );
  }

  const parts = [t("cover", { value: formatPercent(view.cover, locale) })];
  if (view.rain !== null) parts.push(t("rain", { value: formatPercent(view.rain, locale) }));

  return (
    <div className="flex flex-col gap-0.5 rounded-md bg-muted px-3 py-2 text-xs" data-testid="weather">
      <p className="flex items-center gap-1.5 font-medium">
        <CloudSun className="size-3.5 shrink-0" aria-hidden />
        {time ? t("titleAt", { time }) : t("title")}
      </p>
      <p>
        {view.temperatureC !== null && `${formatTemperature(view.temperatureC, locale)} · `}
        {t(`sky.${skyOf(view.cover)}`)}
      </p>
      <p className="text-muted-foreground">{parts.join(" · ")}</p>
      <p className="text-muted-foreground">{t("source")}</p>
    </div>
  );
}
