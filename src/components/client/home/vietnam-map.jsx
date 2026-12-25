"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import { cn } from "@/utils/cn";
import {
  HOANG_SA,
  LABEL_X,
  MAP_HEIGHT,
  MAP_TOP,
  MAP_WIDTH,
  NEIGHBOURS,
  PROVINCES,
  ROAD,
  TRUONG_SA,
} from "@/utils/vietnam-map";

const at = (x, y) => ({ left: `${(x / MAP_WIDTH) * 100}%`, top: `${((y - MAP_TOP) / MAP_HEIGHT) * 100}%` });

/** From a point at 45° to its label's height, then straight across. */
function leader({ x, y }, labelY) {
  const bend = Math.min(x + Math.abs(labelY - y), LABEL_X - 22);
  return `M${x},${y}L${bend},${labelY}H${LABEL_X - 7}`;
}

/** The number that ties a point on the map to its row in the list. */
function Badge({ number, active }) {
  return (
    <span
      className={cn(
        "ksb-time flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-brand-700 text-lg leading-none transition-colors",
        active ? "bg-brand-500 text-ink" : "bg-brand-700 text-white group-hover:bg-brand-600",
      )}
    >
      {number}
    </span>
  );
}

function SeaLabel({ x, y, className, children }) {
  return (
    <span
      style={at(x, y)}
      className={cn(
        "pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-center text-sm leading-tight text-ink/75",
        className,
      )}
    >
      {children}
    </span>
  );
}

function MapLink({ point, label, className }) {
  return (
    <a
      href={point.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${label}: ${point.name}`}
      className={cn("ksb-btn-primary", className)}
    >
      {label}
      <ExternalLink className="h-4 w-4" aria-hidden="true" />
    </a>
  );
}

/**
 * The company's points on a map of Việt Nam. Map and details share one
 * selection: wide screens list every point along the route and open the chosen
 * one in place; phones show the chosen one under the map, with arrows to walk
 * along the route.
 *
 * cities: from buildMapCities in utils/vietnam-map
 */
export function VietnamMap({ cities }) {
  const t = useTranslations("client.home_page.network");
  const points = cities.flatMap((city) => city.points.map((point) => ({ ...point, city: city.name, province: city.province })));
  const first = points.find((point) => point.kind === "main_office") ?? points[0];
  const [selectedId, setSelectedId] = useState(first.id);
  const selected = points.find((point) => point.id === selectedId) ?? first;
  const served = new Set(cities.map((city) => city.province));
  const index = points.indexOf(selected);
  const details = (point) => [t(point.kind), point.address].filter(Boolean).join(" · ");

  const arrow = (step, label, Icon) => (
    <button
      type="button"
      aria-label={label}
      disabled={!points[index + step]}
      onClick={() => setSelectedId(points[index + step].id)}
      className="flex h-12 w-12 items-center justify-center rounded-control border border-line-strong text-brand-700 transition-colors hover:bg-brand-50 disabled:opacity-35"
    >
      <Icon className="h-5 w-5" aria-hidden="true" />
    </button>
  );

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-12">
      <div className="relative -mx-4 overflow-hidden bg-primary-100 sm:mx-0 lg:order-last">
        <div
          className="relative mx-auto w-full max-w-[36rem]"
          style={{ aspectRatio: `${MAP_WIDTH} / ${MAP_HEIGHT}` }}
        >
          <svg
            viewBox={`0 ${MAP_TOP} ${MAP_WIDTH} ${MAP_HEIGHT}`}
            role="img"
            aria-label={t("map_label")}
            className="absolute inset-0 h-full w-full overflow-visible"
          >
            <path d={NEIGHBOURS} className="fill-primary-200 stroke-primary-200" strokeWidth="9" strokeLinejoin="round" />
            <g className="stroke-brand-700" strokeWidth="1" strokeOpacity="0.45" strokeLinejoin="round">
              {PROVINCES.map(({ name, path }) => (
                <path key={name} d={path} className={served.has(name) ? "fill-brand-500" : "fill-brand-200"} />
              ))}
            </g>
            {/* Drawn again on top, so its outline is not cut by the neighbours. */}
            {PROVINCES.filter(({ name }) => name === selected.province).map(({ name, path }) => (
              <path key={name} d={path} className="fill-brand-500 stroke-brand-700" strokeWidth="1.5" strokeLinejoin="round" />
            ))}
            <g className="fill-brand-500 stroke-brand-700" strokeWidth="1" strokeOpacity="0.6">
              {[...HOANG_SA, ...TRUONG_SA].map(([x, y]) => (
                <circle key={`${x}-${y}`} cx={x} cy={y} r="4" />
              ))}
            </g>

            <g fill="none" className="stroke-ink" strokeLinejoin="round" opacity="0.7">
              {cities.map(({ id, points: [start], labelY }) => (
                <path
                  key={id}
                  d={leader(start, labelY)}
                  strokeWidth="1.25"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </g>

            <g fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path d={ROAD} className="stroke-white" strokeWidth="8" />
              <path d={ROAD} className="stroke-brand-700" strokeWidth="4" />
            </g>
            {points.map((point) => (
              <circle
                key={point.id}
                cx={point.x}
                cy={point.y}
                r="6"
                strokeWidth="3.5"
                className="fill-white stroke-brand-700"
              />
            ))}
            <circle cx={selected.x} cy={selected.y} r="8.5" strokeWidth="3" className="fill-brand-700 stroke-white" />
          </svg>

          <SeaLabel x={640} y={396} className="w-24">{t("hoang_sa")}</SeaLabel>
          <SeaLabel x={520} y={712} className="w-24">{t("truong_sa")}</SeaLabel>
          <SeaLabel x={560} y={590} className="whitespace-nowrap text-base italic">{t("sea")}</SeaLabel>

          <ul>
            {cities.map(({ id, name, points: cityPoints, labelY }) => {
              const single = cityPoints.length === 1;
              const label = (
                <span className="whitespace-nowrap font-display text-lg font-bold leading-none sm:text-xl">
                  {name}
                </span>
              );
              return (
                <li key={id} style={at(LABEL_X, labelY)} className="absolute flex -translate-y-1/2 items-center gap-1.5">
                  {cityPoints.map((point) => (
                    <button
                      key={point.id}
                      type="button"
                      aria-pressed={point.id === selected.id}
                      aria-label={`${point.number}. ${point.name}, ${name}`}
                      onClick={() => setSelectedId(point.id)}
                      className="group relative flex cursor-pointer items-center gap-1.5 rounded-full after:absolute after:-inset-y-1 after:inset-x-[-2px]"
                    >
                      <Badge number={point.number} active={point.id === selected.id} />
                      {single ? label : null}
                    </button>
                  ))}
                  {single ? null : label}
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <div className="border-b border-line py-5 lg:hidden">
        <div aria-live="polite" className="flex min-h-[5.25rem] items-start gap-3">
          <Badge number={selected.number} active />
          <div className="min-w-0">
            <p className="ksb-heading-sm">{selected.name}</p>
            <p className="mt-1 leading-snug text-muted">{details(selected)}</p>
          </div>
        </div>
        <div className="mt-3 flex gap-2">
          <MapLink point={selected} label={t("open_map")} className="flex-1 whitespace-nowrap !px-2" />
          {arrow(-1, t("previous"), ChevronLeft)}
          {arrow(1, t("next"), ChevronRight)}
        </div>
      </div>

      <ol className="relative hidden flex-col justify-between lg:flex">
        {/* The route itself, running behind the numbers. */}
        <li aria-hidden="true" className="absolute bottom-6 left-[0.75rem] top-6 w-1 bg-brand-700" />
        {points.map((point) => {
          const active = point.id === selected.id;
          return (
            <li key={point.id} className="relative">
              <button
                type="button"
                aria-expanded={active}
                onClick={() => setSelectedId(point.id)}
                className="group flex min-h-[48px] w-full cursor-pointer items-center gap-5 py-2 text-left leading-snug"
              >
                <Badge number={point.number} active={active} />
                <span
                  className={cn(
                    "min-w-0 flex-1 decoration-brand-500 decoration-[3px] underline-offset-4 group-hover:underline",
                    active ? "font-display text-2xl font-bold leading-tight" : "font-medium",
                  )}
                >
                  {point.name}
                </span>
                {active ? null : <span className="shrink-0 text-base text-muted">{point.city}</span>}
              </button>
              {active ? (
                <div className="pb-4 pl-12">
                  <p className="leading-snug text-muted">{details(point)}</p>
                  <MapLink point={point} label={t("open_map")} className="mt-3" />
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
