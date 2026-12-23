import Link from "next/link";
import { KmStone } from "@/components/client/ui/km-stone";
import { formatRouteDuration } from "@/lib/seo/route-seo";
import { formatMoney } from "@/utils/client-format";

/**
 * Every route out of Hà Nội as km stones standing along one road, nearest
 * first. Name and price are always visible; hover or focus adds the duration
 * (touch screens show it outright). Swipes sideways when it does not fit.
 */
export function RoadFromHanoi({ routes, originName, baseHref, locale, labels }) {
  const stops = routes
    .filter((route) => route.distance_km && route.slug)
    .sort((a, b) => a.distance_km - b.distance_km);

  return (
    <div className="relative">
      <div className="overflow-x-auto [scrollbar-color:var(--color-line-strong)_transparent] [scrollbar-width:thin]">
        <ol className="relative mx-auto flex w-max min-w-full justify-between px-4 pb-6 sm:px-6 lg:px-8">
          {/* The road surface and its centre line, behind the stones' feet. */}
          <li
            aria-hidden="true"
            className="absolute inset-x-0 top-[4.25rem] flex h-9 items-center bg-ink"
          >
            <span className="h-1 w-full bg-[repeating-linear-gradient(90deg,var(--color-brand-500)_0_2rem,transparent_2rem_3.5rem)]" />
          </li>
          <li className="relative w-24 shrink-0">
            <KmStone km="0" />
            <span className="mt-12 block font-display text-xl font-bold leading-tight">
              {originName}
            </span>
          </li>
          {stops.map((route) => (
            <li key={route.id} className="relative w-28 shrink-0">
              <Link href={`${baseHref}/${route.slug}`} className="group block">
                <KmStone
                  km={route.distance_km}
                  className="transition-colors group-hover:bg-brand-500"
                />
                <span className="mt-12 block font-display text-xl font-bold leading-tight decoration-brand-500 decoration-[3px] underline-offset-4 group-hover:underline">
                  {route.name.split(/\s+-\s+/).pop()}
                </span>
                <span className="block text-base">
                  {route.price_default > 0
                    ? formatMoney(route.price_default, locale)
                    : labels.contact}
                </span>
                <span className="block text-sm text-muted transition-opacity [@media(hover:hover)]:opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100">
                  {formatRouteDuration(route.duration)}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
