"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ArrowLeftRight, ArrowUpDown, Loader2, Plus, Search, X } from "lucide-react";
import { ClientDatePicker } from "@/components/client/forms/date-picker";
import {
  LocationField,
  normalizeLocationText,
} from "@/components/client/search/location-field";
import { listRoutes } from "@/services/booking-api";
import { localePath, CLIENT_ROUTES } from "@/services/client-routes";
import { todayIso } from "@/utils/client-format";
import { cn } from "@/utils/cn";

function findLocation(locations, id) {
  if (id == null || id === "") return null;
  const numericId = Number(id);
  if (!Number.isFinite(numericId)) return null;
  return locations.find((item) => item.id === numericId) ?? null;
}

/**
 * Trip search card: origin ⇄ destination, departure date, optional return
 * date. Resolves the matching route and navigates to its detail page.
 */
export function SearchBar({
  locale,
  provinces,
  submitLabel,
  initialOriginId,
  initialDestinationId,
  initialDate,
  initialReturnDate,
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
  const [loading, setLoading] = useState(false);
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
    setLoading(true);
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
      router.push(
        `${localePath(locale, CLIENT_ROUTES.routesIndex)}/${route.slug}?${query.toString()}`,
      );
    } catch {
      setError(t("no_results"));
    } finally {
      setLoading(false);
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
      <form
        onSubmit={handleSubmit}
        className="rounded-hero border border-white/40 bg-surface p-3 text-ink shadow-lift sm:p-4"
      >
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,0.8fr)_auto] lg:items-center lg:gap-2">
          {/* Origin ⇄ destination share one wrapper so the swap button can sit between them. */}
          <div className="relative grid gap-3 lg:col-span-2 lg:grid-cols-2 lg:gap-2">
            <LocationField
              iconSrc="/assets/client/icons/pickup.svg"
              iconAlt={t("origin_icon_alt")}
              locations={locations}
              value={origin}
              open={activeDropdown === "origin"}
              onToggle={() => toggleDropdown("origin")}
              onSelect={(item) => selectLocation("origin", item)}
              labels={fieldLabels("origin")}
            />
            <button
              type="button"
              onClick={swapLocations}
              aria-label={t("swap_aria")}
              className={cn(
                "absolute right-4 top-1/2 z-[1] inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-line-strong bg-surface text-ink shadow-card transition hover:border-brand-600 hover:text-brand-700 active:rotate-180",
                "lg:left-1/2 lg:right-auto lg:-translate-x-1/2",
                activeDropdown && "lg:hidden",
              )}
            >
              <ArrowUpDown className="h-4 w-4 lg:hidden" aria-hidden="true" />
              <ArrowLeftRight className="hidden h-4 w-4 lg:block" aria-hidden="true" />
            </button>
            <LocationField
              iconSrc="/assets/client/icons/dropoff.svg"
              iconAlt={t("destination_icon_alt")}
              locations={locations}
              value={destination}
              open={activeDropdown === "destination"}
              onToggle={() => toggleDropdown("destination")}
              onSelect={(item) => selectLocation("destination", item)}
              labels={fieldLabels("destination")}
            />
          </div>

          <div className="grid grid-cols-2 gap-3 lg:col-span-2 lg:gap-2">
            <ClientDatePicker
              label={t("departure_label")}
              value={departureDate}
              onChange={onDepartureChange}
              min={todayIso()}
              locale={locale}
              placeholder={t("date_placeholder")}
              variant="search"
              className="h-16"
            />
            {showReturn ? (
              <div className="relative">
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
                  className="h-16"
                />
                <button
                  type="button"
                  onClick={removeReturnDate}
                  className="absolute right-2 top-1/2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-muted transition hover:bg-rose-50 hover:text-rose-600"
                  aria-label={t("remove_return_aria")}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowReturn(true)}
                className="flex h-16 w-full items-center justify-center gap-2 rounded-control border border-dashed border-line-strong text-sm font-semibold text-muted transition hover:border-brand-600 hover:bg-brand-50 hover:text-brand-800"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span className="truncate">{t("add_return")}</span>
              </button>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="ksb-btn-primary h-14 w-full px-7 text-base lg:h-16 lg:w-auto"
          >
            {loading ? (
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
            ) : (
              <Search className="h-5 w-5" aria-hidden="true" />
            )}
            <span>{loading ? t("loading") : submitLabel || t("submit")}</span>
          </button>
        </div>
        {error ? (
          <p
            role="alert"
            className="mt-3 rounded-control border border-rose-100 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700"
          >
            {error}
          </p>
        ) : null}
      </form>
    </div>
  );
}
