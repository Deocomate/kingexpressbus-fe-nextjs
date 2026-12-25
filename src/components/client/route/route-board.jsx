"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Photo } from "@/components/client/photos/photo";
import { KmStone } from "@/components/client/ui/km-stone";
import { RouteRowLine } from "@/components/client/route/route-row-line";
import { formatRouteDuration } from "@/lib/seo/route-seo";
import { formatMoney, routeThumbnail } from "@/utils/client-format";
import { cn } from "@/utils/cn";

/**
 * Routes as a departure board: km stone, name, duration, price. On wide
 * screens the photo beside the board follows the row under the pointer or
 * keyboard focus; the photo is decoration only, so phones simply skip it.
 *
 * labels: { priceFrom, contact, updating, showAll }. `initialCount` keeps a long
 * board short behind a "show all" button.
 */
export function RouteBoard({
  routes,
  baseHref,
  locale,
  labels,
  initialCount = Infinity,
  className,
}) {
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? routes : routes.slice(0, initialCount);
  const [activeId, setActiveId] = useState(routes[0]?.id);
  const active = routes.find((route) => route.id === activeId) ?? routes[0];
  if (!active) return null;

  return (
    <div
      className={cn(
        "grid lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:gap-10",
        className,
      )}
    >
      <div>
      <ul className="border-t-2 border-ink">
        {shown.map((route) => (
          <li key={route.id}>
            <Link
              href={`${baseHref}/${route.slug}`}
              onMouseEnter={() => setActiveId(route.id)}
              onFocus={() => setActiveId(route.id)}
              className="group relative grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-4 border-b border-line py-3 transition-colors hover:bg-brand-50 sm:gap-6 lg:pr-3"
            >
              <KmStone km={route.distance_km} />
              <span className="min-w-0">
                <span className="block font-display text-[1.6rem] font-bold leading-tight md:text-3xl">
                  {route.name}
                </span>
                <span className="block text-muted">
                  {formatRouteDuration(route.duration) || labels.updating}
                </span>
              </span>
              <span className="flex items-center gap-4 text-right">
                <span>
                  <span className="block text-sm text-muted">{labels.priceFrom}</span>
                  <span className="ksb-price block text-2xl leading-tight">
                    {route.price_default > 0
                      ? formatMoney(route.price_default, locale)
                      : labels.contact}
                  </span>
                </span>
                <ArrowRight
                  className="hidden h-6 w-6 text-line-strong transition-colors group-hover:text-ink sm:block"
                  aria-hidden="true"
                />
              </span>
              <RouteRowLine />
            </Link>
          </li>
        ))}
      </ul>
      {shown.length < routes.length ? (
        <button
          type="button"
          onClick={() => setShowAll(true)}
          className="ksb-btn-secondary mt-6"
        >
          {labels.showAll}
        </button>
      ) : null}
      </div>
      <div className="relative hidden lg:block">
        <div className="sticky top-16 h-[min(100%,calc(100vh-6rem))]">
          <Photo
            key={active.id}
            src={routeThumbnail(active)}
            alt=""
            sizes="(min-width: 1024px) 38vw, 1px"
            className="object-cover"
          />
        </div>
      </div>
    </div>
  );
}
