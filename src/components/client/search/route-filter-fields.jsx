"use client";
import { useTranslations } from "next-intl";
import { formatMoney } from "@/utils/client-format";
import { filterTrips, timeRangeOf } from "@/utils/trip-filters";

function toggle(values, value) {
  return values.includes(value) ? values.filter((v) => v !== value) : [...values, value];
}

/** Checkboxes under one heading, each with the number of trips it would show. */
function CheckGroup({ title, options, selected, onToggle }) {
  if (options.length < 2) return null;
  return (
    <fieldset className="border-b border-line py-4 first:pt-0 last:border-b-0 lg:py-3">
      <legend className="float-left mb-1 w-full font-semibold">{title}</legend>
      <div className="clear-both">
        {options.map((option) => {
          const checked = selected.includes(option.value);
          return (
            <label
              key={option.value}
              className="flex min-h-[44px] cursor-pointer items-center gap-3 leading-tight hover:bg-brand-50 lg:min-h-[34px]"
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => onToggle(option.value)}
                className="h-5 w-5 shrink-0 accent-brand-700"
              />
              <span className="min-w-0 flex-1">{option.label}</span>
              <span className="text-sm text-muted">{option.count}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/**
 * Departure time, bus, top price and amenities for the trips of one day.
 * Controlled: every change applies at once.
 */
export function RouteFilterFields({ items, options, filters, onChange, locale }) {
  const t = useTranslations("client.route_show");
  const countIn = (group, test) => filterTrips(items, filters, group).filter(test).length;
  const lowest = options.prices[0];
  const highest = options.prices[options.prices.length - 1];
  const priceIndex =
    filters.priceMax == null
      ? options.prices.length - 1
      : Math.max(0, options.prices.findLastIndex((price) => price <= filters.priceMax));

  return (
    <div>
      <CheckGroup
        title={t("filters.time_range_title")}
        options={options.timeRanges.map((key) => ({
          value: key,
          label: t(`filters.time_range_${key}`),
          count: countIn("timeRanges", (item) => timeRangeOf(item.start) === key),
        }))}
        selected={filters.timeRanges}
        onToggle={(value) => onChange({ timeRanges: toggle(filters.timeRanges, value) })}
      />
      <CheckGroup
        title={t("filters.bus_type_title")}
        options={options.buses.map((bus) => ({
          value: bus,
          label: bus,
          count: countIn("buses", (item) => item.bus === bus),
        }))}
        selected={filters.buses}
        onToggle={(value) => onChange({ buses: toggle(filters.buses, value) })}
      />
      {options.prices.length > 1 ? (
        <div className="border-b border-line py-4 last:border-b-0 lg:py-3">
          <label htmlFor="filter-price-max" className="flex items-baseline justify-between gap-3">
            <span className="font-semibold">{t("filters.price_max")}</span>
            <span className="ksb-price text-xl">
              {formatMoney(options.prices[priceIndex], locale)}
            </span>
          </label>
          {/* Steps are the fares on sale that day, so every stop changes the list. */}
          <input
            id="filter-price-max"
            type="range"
            min={0}
            max={options.prices.length - 1}
            step={1}
            value={priceIndex}
            aria-valuetext={formatMoney(options.prices[priceIndex], locale)}
            onChange={(event) => {
              const index = Number(event.target.value);
              onChange({
                priceMax: index === options.prices.length - 1 ? null : options.prices[index],
              });
            }}
            className="mt-2 h-11 w-full lg:mt-1 cursor-pointer accent-brand-700 lg:h-8"
          />
          <div className="flex justify-between text-sm text-muted">
            <span>{formatMoney(lowest, locale)}</span>
            <span>{formatMoney(highest, locale)}</span>
          </div>
        </div>
      ) : null}
      {options.services.length > 0 ? (
        <CheckGroup
          title={t("filters.services_title")}
          options={options.services.map((service) => ({
            value: service,
            label: service,
            count: countIn("services", (item) => item.services.includes(service)),
          }))}
          selected={filters.services}
          onToggle={(value) => onChange({ services: toggle(filters.services, value) })}
        />
      ) : null}
      {options.hasSoldOut ? (
        <label className="flex min-h-[52px] cursor-pointer items-center gap-3 hover:bg-brand-50">
          <input
            type="checkbox"
            checked={filters.hasSeats}
            onChange={() => onChange({ hasSeats: !filters.hasSeats })}
            className="h-5 w-5 accent-brand-700"
          />
          {t("quick_filters.has_seats")}
        </label>
      ) : null}
    </div>
  );
}
