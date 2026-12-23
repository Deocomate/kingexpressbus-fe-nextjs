"use client";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { ExternalLink, Loader2 } from "lucide-react";
import { mapEmbedRouteUrl, mapEmbedUrl, mapsSearchUrl } from "@/utils/stop-map";
import { cn } from "@/utils/cn";

const TYPING_PAUSE_MS = 700;

/**
 * Follows `value` once it has stopped changing, so typing a hotel address does
 * not reload the map on every key.
 */
export function useSettled(value) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), TYPING_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [value]);
  return settled;
}

/**
 * Map of the chosen pickup / drop-off. The parent owns `view` and switches it
 * when a stop is picked; the tabs let guests go back or see the whole drive.
 *
 * pickup / dropoff: { label, query, approx } from utils/stop-map, or null when
 * nothing is chosen or the stop has no text to look up (`missing`).
 */
export function StopMap({
  view,
  onViewChange,
  pickup,
  dropoff,
  missing,
  cityQuery,
  locale,
  className,
}) {
  const t = useTranslations("client.booking.map");
  const [loadedSrc, setLoadedSrc] = useState(null);

  const isRoute = view === "route" && pickup && dropoff;
  const place = view === "dropoff" ? dropoff : pickup;
  const src = isRoute
    ? mapEmbedRouteUrl({ from: pickup.query, to: dropoff.query, locale })
    : mapEmbedUrl({
        query: place?.query ?? cityQuery,
        zoom: place ? (place.approx || place.area ? 15 : 16) : 12,
        locale,
      });

  let caption = place?.label;
  let note = null;
  if (isRoute) {
    caption = `${pickup.label} → ${dropoff.label}`;
  } else if (!place) {
    caption = missing ? t("missing") : t(`prompt_${view === "dropoff" ? "dropoff" : "pickup"}`);
  } else if (place.approx) {
    note = t("approx");
  }

  const tabs = [
    { key: "pickup", label: t("tab_pickup") },
    { key: "dropoff", label: t("tab_dropoff") },
    { key: "route", label: t("tab_route"), disabled: !pickup || !dropoff },
  ];

  return (
    <section
      aria-label={t("title")}
      className={cn("flex flex-col border-ink bg-surface lg:border-2", className)}
    >
      <div className="order-last flex gap-5 border-t border-line px-4 lg:order-first lg:border-b lg:border-t-0">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            aria-pressed={view === tab.key}
            disabled={tab.disabled}
            onClick={() => onViewChange(tab.key)}
            className={cn(
              "ksb-tab disabled:cursor-not-allowed disabled:opacity-45",
              view === tab.key && "ksb-tab--active",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="relative min-h-0 flex-1 bg-panel">
        {/* A fresh iframe per address: changing src would add browser history. */}
        <iframe
          key={src}
          src={src}
          title={caption}
          onLoad={() => setLoadedSrc(src)}
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
          className="absolute inset-0 h-full w-full border-0"
        />
        {loadedSrc !== src ? (
          <div className="absolute inset-0 flex items-center justify-center bg-panel">
            <Loader2 className="h-7 w-7 animate-spin text-brand-700" aria-hidden="true" />
          </div>
        ) : null}
      </div>

      <div className="flex min-h-[48px] items-center justify-between gap-4 bg-brand-500 px-4 py-2 leading-snug">
        <p aria-live="polite" className="min-w-0">
          <span className="line-clamp-2 font-semibold">{caption}</span>
          {note ? <span className="block text-sm">{note}</span> : null}
        </p>
        {place && !isRoute ? (
          <a
            href={mapsSearchUrl(place.query)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[32px] shrink-0 items-center gap-1.5 font-semibold underline-offset-4 hover:underline"
          >
            Google Maps
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
        ) : null}
      </div>
    </section>
  );
}
