"use client";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ArrowLeftRight, ArrowUpDown, Plus, Search, X } from "lucide-react";
import { ClientDatePicker } from "@/components/client/forms/date-picker";
import {
  LocationField,
  normalizeLocationText,
} from "@/components/client/search/location-field";
import { BusArt } from "@/components/client/travel/travel-art";
import { listRoutes } from "@/services/booking-api";
import { localePath, CLIENT_ROUTES } from "@/services/client-routes";
import { formatIsoDate, todayIso } from "@/utils/client-format";

function findLocation(locations, id) {
  if (id == null || id === "") return null;
  const numericId = Number(id);
  if (!Number.isFinite(numericId)) return null;
  return locations.find((item) => item.id === numericId) ?? null;
}

/**
 * Trip search card: origin ⇄ destination, departure date, optional return
 * date. Resolves the matching route and navigates to its detail page.
 *
 * `collapsible`: on phones start as one summary row that opens the form, for
 * pages where the results matter more than searching again.
 */
export function SearchBar({
  locale,
  provinces,
  submitLabel,
  initialOriginId,
  initialDestinationId,
  initialDate,
  initialReturnDate,
  collapsible = false,
}) {
  const t = useTranslations("client.search");
  const router = useRouter();
  const locations = useMemo(
    () =>
      provinces.map((p) => ({
        id: p.id,
        type: "province",
        name: p.name,
        normalized: normalizeLocationText(p.name),
      })),
    [provinces],
  );
  const [origin, setOrigin] = useState(
    () => findLocation(locations, initialOriginId) ?? locations[0] ?? null,
  );
  const [destination, setDestination] = useState(
    () =>
      findLocation(locations, initialDestinationId) ??
      locations[1] ??
      locations[0] ??
      null,
  );
  const [departureDate, setDepartureDate] = useState(
    () => initialDate || todayIso(),
  );
  const [returnDate, setReturnDate] = useState(() => initialReturnDate || "");
  const [showReturn, setShowReturn] = useState(() => !!initialReturnDate);
  const [activeDropdown, setActiveDropdown] = useState(null);
  const [error, setError] = useState(null);
  const [looking, setLooking] = useState(false);
  // Stays true until the route page is ready, so the button never looks idle.
  const [opening, startOpening] = useTransition();
  const loading = looking || opening;
  const [swaps, setSwaps] = useState(0);
  const [expanded, setExpanded] = useState(!collapsible);
  const rootRef = useRef(null);

  // Keep fields in sync when the parent route/search context changes
  // (e.g. soft-nav between /tuyen-duong/[slug] pages).
  useEffect(() => {
    const nextOrigin = findLocation(locations, initialOriginId);
    if (nextOrigin) setOrigin(nextOrigin);
    const nextDestination = findLocation(locations, initialDestinationId);
    if (nextDestination) setDestination(nextDestination);
  }, [locations, initialOriginId, initialDestinationId]);
  useEffect(() => {
    if (initialDate) setDepartureDate(initialDate);
  }, [initialDate]);
  useEffect(() => {
    if (initialOriginId == null && initialDestinationId == null) return;
    if (initialReturnDate) {
      setReturnDate(initialReturnDate);
      setShowReturn(true);
    } else {
      setReturnDate("");
      setShowReturn(false);
    }
  }, [initialOriginId, initialDestinationId, initialReturnDate]);
  useEffect(() => {
    if (!activeDropdown) return;
    function onPointerDown(event) {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setActiveDropdown(null);
      }
    }
    function onKeyDown(event) {
      if (event.key === "Escape") setActiveDropdown(null);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [activeDropdown]);

  function toggleDropdown(field) {
    setActiveDropdown((current) => (current === field ? null : field));
    setError(null);
  }
  function selectLocation(field, item) {
    if (field === "origin") setOrigin(item);
    else setDestination(item);
    setActiveDropdown(null);
    setError(null);
  }
  function swapLocations() {
    setOrigin(destination);
    setDestination(origin);
    setSwaps((n) => n + 1);
    setError(null);
  }
  function removeReturnDate() {
    setReturnDate("");
    setShowReturn(false);
  }
  function onDepartureChange(value) {
    setDepartureDate(value);
    setError(null);
    if (returnDate && value && returnDate < value) {
      setReturnDate("");
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError(null);
    if (!origin || !destination) {
      setError(t("validation.select_suggestion"));
      return;
    }
    if (origin.id === destination.id && origin.type === destination.type) {
      setError(t("validation.different_locations"));
      return;
    }
    if (!departureDate) {
      setError(t("date_placeholder"));
      return;
    }
    setLooking(true);
    try {
      const routes = await listRoutes({
        originProvinceId: origin.id,
        destinationProvinceId: destination.id,
      });
      const route = routes[0];
      if (!route) {
        setError(t("no_results"));
        return;
      }
      const query = new URLSearchParams({ date: departureDate });
      if (showReturn && returnDate) query.set("return_date", returnDate);
      startOpening(() => {
        router.push(
          `${localePath(locale, CLIENT_ROUTES.routesIndex)}/${route.slug}?${query.toString()}`,
        );
      });
    } catch {
      setError(t("no_results"));
    } finally {
      setLooking(false);
    }
  }

  const fieldLabels = (field) => ({
    field: t(`${field}_label`),
    placeholder: t(`${field}_placeholder`),
    noResults: t("no_results"),
    typeLabel: (type) => t(`types.${type}`),
  });

  return (
    <div ref={rootRef} className="ksb-search-bar">
      {!expanded ? (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          aria-expanded="false"
          className="flex min-h-14 w-full items-center gap-3 border-2 border-ink bg-surface px-4 text-left lg:hidden"
        >
          <Search className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate font-display text-xl font-bold">
            {origin?.name} - {destination?.name}, {formatIsoDate(departureDate).slice(0, 5)}
          </span>
          <span className="ksb-link shrink-0">{t("change")}</span>
        </button>
      ) : null}
      <form
        onSubmit={handleSubmit}
        className={`border-2 border-ink bg-surface text-ink ${expanded ? "" : "max-lg:hidden"}`}
      >
        <div className="grid divide-y divide-line lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_auto] lg:divide-x lg:divide-y-0">
          {/* The swap button has its own cell, so it never covers a field. */}
          <div className="grid grid-cols-[minmax(0,1fr)_3.5rem] lg:grid-cols-[minmax(0,1fr)_3.5rem_minmax(0,1fr)]">
            <LocationField
              kind="origin"
              locations={locations}
              value={origin}
              open={activeDropdown === "origin"}
              onToggle={() => toggleDropdown("origin")}
              onSelect={(item) => selectLocation("origin", item)}
              labels={fieldLabels("origin")}
            />
            <div className="row-span-2 flex items-center justify-center border-l border-line lg:row-span-1 lg:border-x">
              <button
                type="button"
                onClick={swapLocations}
                aria-label={t("swap_aria")}
                className="inline-flex h-full w-full items-center justify-center text-ink transition-colors hover:bg-brand-100"
              >
                <span
                  className="transition-transform duration-300"
                  style={{ transform: `rotate(${swaps * 180}deg)` }}
                >
                  <ArrowUpDown className="h-5 w-5 lg:hidden" aria-hidden="true" />
                  <ArrowLeftRight className="hidden h-5 w-5 lg:block" aria-hidden="true" />
                </span>
              </button>
            </div>
            <LocationField
              kind="destination"
              locations={locations}
              value={destination}
              open={activeDropdown === "destination"}
              onToggle={() => toggleDropdown("destination")}
              onSelect={(item) => selectLocation("destination", item)}
              labels={fieldLabels("destination")}
              className="border-t border-line lg:border-t-0"
            />
          </div>

          <div className="grid grid-cols-2 divide-x divide-line">
            <ClientDatePicker
              label={t("departure_label")}
              value={departureDate}
              onChange={onDepartureChange}
              min={todayIso()}
              locale={locale}
              placeholder={t("date_placeholder")}
              variant="search"
            />
            {showReturn ? (
              <div className="relative [&_.ksb-search-field]:pr-11">
                <ClientDatePicker
                  label={t("return_label")}
                  value={returnDate}
                  onChange={(val) => {
                    setReturnDate(val);
                    setError(null);
                  }}
                  min={departureDate || todayIso()}
                  locale={locale}
                  placeholder={t("date_placeholder")}
                  variant="search"
                    />
                <button
                  type="button"
                  onClick={removeReturnDate}
                  className="absolute right-0 top-0 inline-flex h-full w-11 items-center justify-center text-muted transition-colors hover:text-danger"
                  aria-label={t("remove_return_aria")}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowReturn(true)}
                className="flex h-16 w-full items-center justify-center gap-2 px-2 font-medium lg:h-[4.5rem] text-muted transition-colors hover:bg-brand-50 hover:text-ink"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span className="truncate">{t("add_return")}</span>
              </button>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="ksb-btn-primary relative h-14 w-full overflow-clip disabled:opacity-100 rounded-none px-6 text-lg xl:px-8 lg:h-[4.5rem] lg:w-auto"
          >
            {loading ? (
              <span className="ksb-button-bus" aria-hidden="true">
                <BusArt className="w-7" />
              </span>
            ) : (
              <Search className="h-5 w-5" aria-hidden="true" />
            )}
            <span>{loading ? t("loading") : submitLabel || t("submit")}</span>
          </button>
        </div>
        {error ? (
          <p
            role="alert"
            className="border-t border-line px-4 py-3 font-medium text-danger"
          >
            {error}
          </p>
        ) : null}
      </form>
    </div>
  );
}
