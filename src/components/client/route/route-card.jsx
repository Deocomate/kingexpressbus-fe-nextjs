import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Clock3, MapPinned, Route as RouteIcon } from "lucide-react";
import { formatRouteDuration } from "@/lib/seo/route-seo";
import { formatMoney, routeThumbnail } from "@/utils/client-format";

function priceText(route, locale, contactLabel) {
  return route.price_default > 0
    ? formatMoney(route.price_default, locale)
    : contactLabel;
}

/**
 * Vertical image tile for route grids (home, about). Price sits on the image
 * so the grid scans like the "popular routes" rails on major booking sites.
 *
 * labels: { priceFrom, contact, updating }
 */
export function RouteTile({ route, href, locale, labels, priority = false }) {
  return (
    <Link
      href={href}
      className="ksb-card group flex flex-col overflow-hidden"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-panel">
        <Image
          src={routeThumbnail(route)}
          alt={route.name}
          fill
          priority={priority}
          sizes="(min-width: 1280px) 300px, (min-width: 768px) 45vw, 100vw"
          className="object-cover transition duration-500 group-hover:scale-105"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-linear-to-t from-contrast-900/70 via-transparent to-transparent"
          aria-hidden="true"
        />
        <div className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-2">
          <span className="rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-ink shadow-xs">
            {labels.priceFrom}{" "}
            <span className="ksb-price font-extrabold">
              {priceText(route, locale, labels.contact)}
            </span>
          </span>
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <h3 className="line-clamp-2 text-base font-extrabold leading-snug text-ink transition-colors group-hover:text-brand-700">
          {route.name}
        </h3>
        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-muted">
          <span className="inline-flex items-center gap-1.5">
            <Clock3 className="h-4 w-4 text-brand-600" aria-hidden="true" />
            {formatRouteDuration(route.duration) || labels.updating}
          </span>
          {route.distance_km ? (
            <span className="inline-flex items-center gap-1.5">
              <RouteIcon className="h-4 w-4 text-brand-600" aria-hidden="true" />
              {route.distance_km} km
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  );
}

/**
 * Horizontal list row for the routes index: image, route facts, price + CTA.
 *
 * labels: { from, cta, contact, notAvailable }
 */
export function RouteListCard({
  route,
  href,
  locale,
  labels,
  originName,
  destinationName,
  priority = false,
}) {
  return (
    <Link
      href={href}
      className="ksb-route-card group grid overflow-hidden md:grid-cols-[220px_minmax(0,1fr)_auto]"
    >
      <div className="relative min-h-44 overflow-hidden bg-panel md:min-h-full">
        <Image
          src={routeThumbnail(route)}
          alt={route.name}
          fill
          priority={priority}
          sizes="(min-width: 768px) 220px, 100vw"
          className="object-cover transition duration-500 group-hover:scale-105"
        />
      </div>

      <div className="flex min-w-0 flex-col justify-center gap-4 p-5 md:p-6">
        <div>
          <h3 className="line-clamp-2 font-display text-xl font-extrabold text-ink transition-colors group-hover:text-brand-700">
            {route.name}
          </h3>
          {originName || destinationName ? (
            <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
              <MapPinned className="h-4 w-4 text-brand-600" aria-hidden="true" />
              <span>{originName ?? "—"}</span>
              <ArrowRight className="h-3.5 w-3.5 text-line-strong" aria-hidden="true" />
              <span>{destinationName ?? "—"}</span>
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2 text-sm">
          <span className="ksb-badge">
            <Clock3 className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
            {formatRouteDuration(route.duration) || labels.notAvailable}
          </span>
          {route.distance_km ? (
            <span className="ksb-badge">
              <RouteIcon className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
              {route.distance_km} km
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-line p-5 md:min-w-52 md:flex-col md:items-end md:justify-center md:border-l md:border-t-0 md:p-6">
        <div className="md:text-right">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
            {labels.from}
          </p>
          <p className="ksb-price mt-1 text-2xl font-extrabold">
            {priceText(route, locale, labels.contact)}
          </p>
        </div>
        <span className="ksb-btn-primary px-5 text-sm">
          {labels.cta}
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}
