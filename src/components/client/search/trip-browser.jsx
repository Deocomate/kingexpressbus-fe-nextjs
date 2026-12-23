"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { SlidersHorizontal, X } from "lucide-react";
import { FeedbackEmpty } from "@/components/client/ui/feedback-state";
import { RouteFilterFields } from "@/components/client/search/route-filter-fields";
import { useBodyScrollLock } from "@/hooks/use-body-scroll-lock";
import { cn } from "@/utils/cn";
import {
  EMPTY_FILTERS,
  SORTS,
  countActive,
  filterOptions,
  filterTrips,
  filtersToQuery,
  sortTrips,
} from "@/utils/trip-filters";

/**
 * The day's trips with their filters. Rows are rendered on the server and
 * passed in `rows` (by trip id); this only decides which show and in what
 * order, so filtering is instant. Filters live in the URL and stay on when the
 * date changes.
 *
 * From lg the panel sits beside the list. On phones a sticky toolbar holds
 * sorting and one-tap departure times, and the full panel opens as a sheet.
 */
export function TripBrowser({ items, rows, initialFilters, date, locale }) {
  const t = useTranslations("client.route_show");
  const [filters, setFilters] = useState(initialFilters);
  const [sheetOpen, setSheetOpen] = useState(false);
  const triggerRef = useRef(null);
  const closeRef = useRef(null);
  const options = useMemo(() => filterOptions(items), [items]);
  const shown = useMemo(
    () => sortTrips(filterTrips(items, filters), filters.sort),
    [items, filters],
  );
  const active = countActive(filters);

  useBodyScrollLock(sheetOpen);

  useEffect(() => {
    const query = filtersToQuery(window.location.search, filters);
    if (query !== window.location.search.slice(1)) {
      window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
    }
  }, [filters, date]);

  useEffect(() => {
    if (!sheetOpen) return undefined;
    closeRef.current?.focus();
    function onKeyDown(event) {
      if (event.key === "Escape") closeSheet();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sheetOpen]);

  function change(patch) {
    setFilters((current) => ({ ...current, ...patch }));
  }
  function clear() {
    setFilters((current) => ({ ...EMPTY_FILTERS, sort: current.sort }));
  }
  function closeSheet() {
    setSheetOpen(false);
    triggerRef.current?.focus();
  }
  function toggleTime(key) {
    change({
      timeRanges: filters.timeRanges.includes(key)
        ? filters.timeRanges.filter((value) => value !== key)
        : [...filters.timeRanges, key],
    });
  }

  const fields = (
    <RouteFilterFields
      items={items}
      options={options}
      filters={filters}
      onChange={change}
      locale={locale}
    />
  );
  const clearButton =
    active > 0 ? (
      <button type="button" onClick={clear} className="ksb-link min-h-[44px] shrink-0">
        {t("quick_filters.clear_all")}
      </button>
    ) : null;

  return (
    <div className="lg:grid lg:grid-cols-[15.25rem_minmax(0,1fr)] lg:gap-8 xl:gap-12">
      <aside className="hidden lg:block" aria-label={t("filters.title")}>
        <div className="ksb-scroll-on-hover sticky top-16 -ml-2 max-h-[calc(100vh-5rem)] overflow-y-auto overscroll-contain pb-4 pl-2 pr-3">
          <div className="mb-1 flex h-12 items-center justify-between">
            <h2 className="ksb-heading-sm">{t("filters.title")}</h2>
            {clearButton}
          </div>
          {fields}
        </div>
      </aside>

      <div className="min-w-0">
        <div className="sticky top-14 z-elevated -mx-4 border-b-2 border-ink bg-surface px-4 sm:-mx-6 sm:px-6 lg:static lg:mx-0 lg:px-0">
          <div className="flex h-14 items-center justify-between gap-3 lg:h-12">
            <button
              ref={triggerRef}
              type="button"
              onClick={() => setSheetOpen(true)}
              aria-expanded={sheetOpen}
              aria-controls="trip-filter-sheet"
              className="inline-flex min-h-[44px] items-center gap-2 font-semibold lg:hidden"
            >
              <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
              {t("filters.title")}
              {active > 0 ? (
                <span className="inline-flex h-6 min-w-6 items-center justify-center bg-brand-500 px-1.5">
                  {active}
                </span>
              ) : null}
            </button>
            <p className="hidden text-muted lg:block" role="status">
              {t("filters.showing", { shown: shown.length, total: items.length })}
            </p>
            <label className="flex min-w-0 items-center gap-2">
              <span className="hidden text-muted sm:inline">{t("filters.sort_title")}</span>
              <select
                value={filters.sort}
                onChange={(event) => change({ sort: event.target.value })}
                aria-label={t("filters.sort_title")}
                className="h-11 min-w-0 cursor-pointer bg-surface pr-1 text-right font-semibold lg:text-left"
              >
                {SORTS.map((key) => (
                  <option key={key} value={key}>
                    {t(`filters.sort_${key}`)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {options.timeRanges.length > 1 ? (
            <div
              role="group"
              aria-label={t("filters.time_range_title")}
              className="ksb-scroll-row gap-2 pb-3 lg:hidden"
            >
              {options.timeRanges.map((key) => {
                const on = filters.timeRanges.includes(key);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggleTime(key)}
                    aria-pressed={on}
                    className={cn(
                      "min-h-[44px] shrink-0 whitespace-nowrap rounded-control border px-3.5 font-medium",
                      on ? "border-ink bg-brand-500" : "border-line-strong",
                    )}
                  >
                    {t(`filters.time_range_${key}`)}
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>

        {shown.length > 0 ? (
          shown.map((item) => <div key={item.id}>{rows[item.id]}</div>)
        ) : (
          <div className="py-10">
            <FeedbackEmpty
              title={t("no_trips.filtered_title")}
              action={
                <button type="button" onClick={clear} className="ksb-btn-secondary">
                  {t("no_trips.clear_filters_button")}
                </button>
              }
            />
          </div>
        )}
      </div>

      {sheetOpen ? (
        <div
          className="fixed inset-0 z-drawer bg-contrast-900/70 lg:hidden"
          onClick={closeSheet}
          aria-hidden="true"
        />
      ) : null}
      <div
        id="trip-filter-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={t("filters.title")}
        aria-hidden={!sheetOpen}
        className={cn(
          "fixed inset-x-0 bottom-0 z-drawer flex max-h-[85dvh] flex-col bg-surface transition-[transform,visibility] duration-300 lg:hidden",
          sheetOpen ? "translate-y-0" : "invisible translate-y-full",
        )}
      >
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-line pl-4 pr-1.5">
          <h2 className="ksb-heading-sm">{t("filters.title")}</h2>
          <button
            ref={closeRef}
            type="button"
            onClick={closeSheet}
            aria-label={t("details_modal.close")}
            className="inline-flex size-11 items-center justify-center"
          >
            <X className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-4">{fields}</div>
        <div className="ksb-safe-bottom flex shrink-0 items-center gap-5 border-t border-line px-4 pt-3">
          {clearButton}
          <button type="button" onClick={closeSheet} className="ksb-btn-primary flex-1">
            {t("filters.show_count", { count: shown.length })}
          </button>
        </div>
      </div>
    </div>
  );
}
