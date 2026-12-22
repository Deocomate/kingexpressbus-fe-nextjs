import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarX, Clock3, MapPinned, Sliders, Tag, Ticket, X } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ApiError } from "@/services/api-base";
import {
  getRouteBySlug,
  listProvinces,
  listRoutes,
  searchTrips,
} from "@/services/booking-api";
import { getWebProfile } from "@/services/client-api";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";
import { SearchBar } from "@/components/client/search/search-bar";
import {
  RouteFilterFields,
  RouteFilterClearLink,
} from "@/components/client/search/route-filter-fields";
import { RouteMobileFilterDrawer } from "@/components/client/search/route-mobile-filter-drawer";
import { TripRowCard } from "@/components/client/trip/trip-row-card";
import { MobileStickyBookingBar } from "@/components/client/layout/mobile-sticky-booking-bar";
import { DateStrip } from "@/components/client/search/date-strip";
import { PageHero, HeroChip } from "@/components/client/ui/page-hero";
import { FeedbackEmpty } from "@/components/client/ui/feedback-state";
import {
  formatIsoDate,
  formatMoney,
  routeThumbnail,
  todayIso,
} from "@/utils/client-format";
import {
  RelatedRoutesSection,
  RouteFaqSection,
  RouteOverviewSection,
  RouteStopsSection,
  buildRouteFaq,
} from "@/components/client/route/route-seo-sections";
import {
  JsonLd,
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildPageMetadata,
  buildRouteJsonLd,
  formatRouteDuration,
  relatedRoutes,
  splitRouteStops,
  summarizeTrips,
} from "@/lib/seo";

const TIME_RANGE_KEYS = [
  "early_morning",
  "morning",
  "afternoon",
  "evening",
  "night",
];

export async function generateMetadata({ params }) {
  const { locale, slug } = await params;
  const t = await getTranslations({ locale, namespace: "client.route_show" });
  let route;
  try {
    route = await getRouteBySlug(slug);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      return { title: t("meta_title") };
    }
    throw err;
  }
  const [provinces, todayTrips] = await Promise.all([
    listProvinces().catch(() => []),
    searchTrips({
      originProvinceId: route.province_start_id,
      destinationProvinceId: route.province_end_id,
      date: todayIso(),
    }).catch(() => []),
  ]);
  const { origin, destination } = routeEndNames(route, provinces);
  const price = routeMinPrice(route, summarizeTrips(todayTrips));
  // Generated from live data on purpose: the admin route title/description
  // fields hold one seeded template ("Vé xe A - B") for every route, which
  // would make titles weaker and descriptions near-duplicates.
  const title = price
    ? t("meta_title_price", { name: route.name, price: formatMoney(price, locale) })
    : t("meta_title_dynamic", { name: route.name });
  let description = t("meta_description_dynamic", { name: route.name, origin, destination });
  if (price) {
    description += t("meta_description_price", { price: formatMoney(price, locale) });
  }
  if (todayTrips.length) {
    description += t("meta_description_trips", { count: todayTrips.length });
  }
  const duration = formatRouteDuration(route.duration);
  if (duration) {
    description += t("meta_description_duration", { duration });
  }
  if (route.available_hotel_pickup) {
    description += t("meta_description_hotel_pickup");
  }
  return buildPageMetadata({
    title,
    description,
    locale,
    path: `${CLIENT_ROUTES.routesIndex}/${slug}`,
    images: route.thumbnail_url || undefined,
  });
}

/** Origin / destination display names, falling back to the "A - B" route name. */
function routeEndNames(route, provinces) {
  const byId = (id) => provinces.find((p) => p.id === id)?.name;
  const [nameStart, nameEnd] = String(route.name).split(/\s+-\s+/);
  return {
    origin: byId(route.province_start_id) || nameStart || route.name,
    destination: byId(route.province_end_id) || nameEnd || route.name,
  };
}

/** Lowest fare to advertise: the day's cheapest trip, else the route default. */
function routeMinPrice(route, tripSummary) {
  return tripSummary.lowPrice || (route.price_default > 0 ? route.price_default : 0);
}

function toArray(value) {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

function timeBucket(startTime) {
  const [h] = String(startTime).split(":").map(Number);
  if (h >= 5 && h < 8) return "early_morning";
  if (h >= 8 && h < 12) return "morning";
  if (h >= 12 && h < 17) return "afternoon";
  if (h >= 17 && h < 21) return "evening";
  return "night";
}
export default async function RouteShowPage({ params, searchParams }) {
  const { locale, slug } = await params;
  const sp = await searchParams;
  setRequestLocale(locale);
  let route;
  try {
    route = await getRouteBySlug(slug);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) notFound();
    throw err;
  }
  const date = sp.date ?? todayIso();
  const returnDate = typeof sp.return_date === "string" ? sp.return_date : "";
  const [t, tSeo, provinces, allTrips, allRoutes, webProfile] = await Promise.all([
    getTranslations("client.route_show"),
    getTranslations("client.route_show.seo"),
    listProvinces(),
    searchTrips({
      originProvinceId: route.province_start_id,
      destinationProvinceId: route.province_end_id,
      date,
    }),
    listRoutes().catch(() => []),
    getWebProfile().catch(() => ({})),
  ]);

  // --- Filter state from URL (mirrors TripController::show()'s $filterState) ---
  const filterState = {
    sort: sp.sort ?? "recommended",
    priceMin: sp.price_min ?? "",
    priceMax: sp.price_max ?? "",
    timeRanges: toArray(sp.time_ranges),
    services: toArray(sp.services),
  };
  const hasSeatsFilter = sp.has_seats === "1";

  // --- Facet option sets derived from the unfiltered day's trips ---
  const serviceOptions = Array.from(
    new Set(allTrips.flatMap((trip) => trip.bus_services)),
  ).sort();
  const prices = allTrips.map((trip) => trip.effective_price ?? trip.price);
  const priceRange = {
    min: prices.length ? Math.min(...prices) : 0,
    max: prices.length ? Math.max(...prices) : 0,
  };
  const timeRangeOptions = TIME_RANGE_KEYS.map((key) => ({
    key,
    label: t(`filters.time_range_${key}`),
  }));
  const sortOptions = [
    {
      value: "recommended",
      label: t("filters.sort_recommended"),
    },
    {
      value: "earliest",
      label: t("filters.sort_earliest"),
    },
    {
      value: "latest",
      label: t("filters.sort_latest"),
    },
    {
      value: "price_low",
      label: t("filters.sort_price_low"),
    },
    {
      value: "price_high",
      label: t("filters.sort_price_high"),
    },
    {
      value: "seats_available",
      label: t("filters.sort_seats"),
    },
  ];

  // --- Apply filters ---
  const priceMinNum = filterState.priceMin
    ? Number(filterState.priceMin)
    : null;
  const priceMaxNum = filterState.priceMax
    ? Number(filterState.priceMax)
    : null;
  let trips = allTrips.filter((trip) => {
    const price = trip.effective_price ?? trip.price;
    if (priceMinNum !== null && price < priceMinNum) return false;
    if (priceMaxNum !== null && price > priceMaxNum) return false;
    if (
      filterState.timeRanges.length > 0 &&
      !filterState.timeRanges.includes(timeBucket(trip.start_time))
    )
      return false;
    if (
      filterState.services.length > 0 &&
      !filterState.services.some((s) => trip.bus_services.includes(s))
    )
      return false;
    if (hasSeatsFilter && !(trip.available_seats > 0 && !trip.is_blocked))
      return false;
    return true;
  });

  // --- Apply sort ---
  const sorters = {
    earliest: (a, b) => a.start_time.localeCompare(b.start_time),
    latest: (a, b) => b.start_time.localeCompare(a.start_time),
    price_low: (a, b) =>
      (a.effective_price ?? a.price) - (b.effective_price ?? b.price),
    price_high: (a, b) =>
      (b.effective_price ?? b.price) - (a.effective_price ?? a.price),
    // Bookable trips first; never rank by the seat count itself.
    seats_available: (a, b) =>
      Number(b.available_seats > 0 && !b.is_blocked) -
      Number(a.available_seats > 0 && !a.is_blocked),
  };
  if (sorters[filterState.sort]) {
    trips = [...trips].sort(sorters[filterState.sort]);
  }
  const activeFilterCount =
    (priceMinNum !== null ? 1 : 0) +
    (priceMaxNum !== null ? 1 : 0) +
    filterState.timeRanges.length +
    filterState.services.length +
    (hasSeatsFilter ? 1 : 0);
  const hasActiveFilters = activeFilterCount > 0;
  const showHref = `${localePath(locale, CLIENT_ROUTES.routesIndex)}/${slug}`;
  const clearFiltersUrl = `${showHref}?date=${date}`;
  const priceDisplay =
    route.price_default > 0
      ? t("price_from", { price: formatMoney(route.price_default, locale) })
      : t("price_contact");
  const dateLabel = formatIsoDate(date);

  function quickFilterHref(overrides) {
    const qs = new URLSearchParams();
    qs.set("date", date);
    if (filterState.sort !== "recommended") qs.set("sort", filterState.sort);
    if (filterState.priceMin) qs.set("price_min", filterState.priceMin);
    if (filterState.priceMax) qs.set("price_max", filterState.priceMax);
    filterState.services.forEach((s) => qs.append("services", s));
    let nextTimeRanges = filterState.timeRanges;
    if (overrides.time_range) {
      nextTimeRanges = filterState.timeRanges.includes(overrides.time_range)
        ? filterState.timeRanges.filter((r) => r !== overrides.time_range)
        : [...filterState.timeRanges, overrides.time_range];
    }
    nextTimeRanges.forEach((r) => qs.append("time_ranges", r));
    let nextHasSeats = hasSeatsFilter;
    if (overrides.has_seats !== undefined) nextHasSeats = overrides.has_seats;
    if (nextHasSeats) qs.set("has_seats", "1");
    return `${showHref}?${qs.toString()}`;
  }

  const quickTimeFilters = [
    "early_morning",
    "morning",
    "afternoon",
    "evening",
  ];
  const lowestPrice =
    trips.length > 0
      ? Math.min(...trips.map((trip) => trip.effective_price ?? trip.price))
      : 0;
  const filterLabels = {
    sort_title: t("filters.sort_title"),
    price_title: t("filters.price_title"),
    price_from: t("filters.price_from"),
    price_to: t("filters.price_to"),
    time_range_title: t("filters.time_range_title"),
    services_title: t("filters.services_title"),
    apply_button: t("filters.apply_button"),
    close: t("details_modal.close"),
  };
  const [tNav, tCommon] = await Promise.all([
    getTranslations("client.nav"),
    getTranslations("client.common"),
  ]);
  const routesIndexHref = localePath(locale, CLIENT_ROUTES.routesIndex);

  // --- SEO content (facts, stops, FAQ) built from the same live data ---
  const routePath = `${CLIENT_ROUTES.routesIndex}/${slug}`;
  const keywordName = t("h1", { name: route.name });
  const { origin, destination } = routeEndNames(route, provinces);
  const tripSummary = summarizeTrips(allTrips);
  const minPrice = routeMinPrice(route, tripSummary);
  const priceText = minPrice ? formatMoney(minPrice, locale) : "";
  const durationText = formatRouteDuration(route.duration);
  const { pickups, dropoffs } = splitRouteStops(route.stops);
  const overviewFacts = [
    route.distance_km
      ? { label: tSeo("fact_distance"), value: tSeo("fact_distance_value", { km: route.distance_km }) }
      : null,
    durationText ? { label: tSeo("fact_duration"), value: durationText } : null,
    priceText
      ? { label: tSeo("fact_price"), value: tSeo("fact_price_value", { price: priceText }) }
      : null,
    {
      label: tSeo("fact_departures", { date: dateLabel }),
      value: tSeo("fact_departures_value", { count: tripSummary.count }),
    },
    tripSummary.times.length
      ? { label: tSeo("fact_times"), value: tripSummary.times.join(", ") }
      : null,
    tripSummary.busNames.length
      ? { label: tSeo("fact_buses"), value: tripSummary.busNames.join(", ") }
      : null,
    route.available_hotel_pickup
      ? { label: tSeo("fact_hotel_pickup"), value: tSeo("fact_hotel_pickup_value") }
      : null,
  ].filter(Boolean);
  const faqItems = buildRouteFaq(tSeo, {
    name: route.name,
    origin,
    destination,
    route,
    duration: durationText,
    price: priceText,
    dateLabel,
    trips: tripSummary,
    pickups,
    dropoffs,
    hotline: webProfile.hotline,
  });
  const seoDescription = tSeo("overview_intro", { name: route.name, origin, destination });
  const chipClass = (active) =>
    `inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
      active
        ? "border-ink bg-ink text-white"
        : "border-line bg-surface text-ink hover:border-line-strong hover:bg-panel"
    }`;
  return (
    <main className="ksb-page-has-action-bar">
      <JsonLd
        data={[
          buildRouteJsonLd({
            route,
            locale,
            path: routePath,
            name: keywordName,
            description: seoDescription,
            originName: origin,
            destinationName: destination,
            stops: { pickups, dropoffs },
            tripSummary,
          }),
          buildBreadcrumbJsonLd({
            name: keywordName,
            locale,
            items: [
              { name: tNav("home"), path: CLIENT_ROUTES.home },
              { name: tNav("routes"), path: CLIENT_ROUTES.routesIndex },
              { name: keywordName, path: routePath },
            ],
          }),
          buildFaqJsonLd(faqItems),
        ]}
      />
      <div id="search-section">
        <PageHero
          image={routeThumbnail(route)}
          eyebrow={t("hero_brand")}
          title={keywordName}
          breadcrumbs={[
            { label: tNav("home"), href: localePath(locale, CLIENT_ROUTES.home) },
            { label: tNav("routes"), href: routesIndexHref },
            { label: keywordName },
          ]}
          meta={
            <>
              <HeroChip icon={Ticket}>
                {allTrips.length} {t("hero_trips")}
              </HeroChip>
              <HeroChip icon={Tag}>{priceDisplay}</HeroChip>
              {durationText ? (
                <HeroChip icon={Clock3}>{durationText}</HeroChip>
              ) : null}
              {route.distance_km ? (
                <HeroChip icon={MapPinned}>{route.distance_km} km</HeroChip>
              ) : null}
            </>
          }
        >
          <SearchBar
            locale={locale}
            provinces={provinces}
            initialOriginId={route.province_start_id}
            initialDestinationId={route.province_end_id}
            initialDate={date}
            initialReturnDate={returnDate}
            submitLabel={t("search_submit_label")}
          />
        </PageHero>
      </div>

      <section className="border-b border-line bg-surface py-4">
        <div className="ksb-container">
          <DateStrip
            selectedDate={date}
            today={todayIso()}
            locale={locale}
            hrefFor={(iso) => `${showHref}?date=${iso}`}
          />
        </div>
      </section>

      {allTrips.length > 0 || hasActiveFilters ? (
        <section id="availabilities" className="ksb-section pt-8 md:pt-10">
          <div className="ksb-container">
            <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <h2 className="ksb-heading-md text-ink">{t("results_title")}</h2>
                <p className="mt-1.5 text-sm text-muted">
                  {trips.length < allTrips.length
                    ? t("results_subtitle_filtered", {
                        filtered: trips.length,
                        total: allTrips.length,
                        date: dateLabel,
                      })
                    : t("results_subtitle", {
                        filtered: trips.length,
                        total: allTrips.length,
                        date: dateLabel,
                      })}
                </p>
              </div>
              <RouteMobileFilterDrawer
                action={showHref}
                filterState={filterState}
                sortOptions={sortOptions}
                timeRangeOptions={timeRangeOptions}
                serviceOptions={serviceOptions}
                priceRange={priceRange}
                labels={filterLabels}
                activeFilterCount={activeFilterCount}
                dateValue={date}
                hasSeats={hasSeatsFilter}
                mobileButtonLabel={t("filters.mobile_button")}
                mobileTitle={t("filters.mobile_title")}
              />
            </div>

            <div className="-mx-4 mb-6 flex items-center gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <span className="mr-1 whitespace-nowrap text-sm font-semibold text-muted">
                {t("quick_filters.label")}
              </span>
              {quickTimeFilters.map((key) => (
                <Link
                  key={key}
                  href={quickFilterHref({ time_range: key })}
                  className={chipClass(filterState.timeRanges.includes(key))}
                >
                  {t(`filters.time_range_${key}`)}
                </Link>
              ))}
              <Link
                href={quickFilterHref({ has_seats: !hasSeatsFilter })}
                className={chipClass(hasSeatsFilter)}
              >
                {t("quick_filters.has_seats")}
              </Link>
              {hasActiveFilters ? (
                <Link
                  href={clearFiltersUrl}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("quick_filters.clear_all")}
                </Link>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
              <aside className="hidden lg:block">
                <div className="ksb-filter-shell sticky top-32">
                  <div className="flex items-center justify-between border-b border-line px-5 py-4">
                    <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
                      <Sliders className="h-4 w-4 text-brand-600" aria-hidden="true" />
                      {t("filters.sidebar_title")}
                    </h3>
                    {hasActiveFilters ? (
                      <span className="inline-flex items-center justify-center rounded-full bg-brand-100 px-2.5 py-0.5 text-xs font-bold text-brand-800">
                        {activeFilterCount} {t("filters.active")}
                      </span>
                    ) : null}
                  </div>
                  <form action={showHref} method="get" className="flex flex-col">
                    <input type="hidden" name="date" value={date} />
                    {hasSeatsFilter ? (
                      <input type="hidden" name="has_seats" value="1" />
                    ) : null}
                    <RouteFilterFields
                      filterState={filterState}
                      sortOptions={sortOptions}
                      timeRangeOptions={timeRangeOptions}
                      serviceOptions={serviceOptions}
                      priceRange={priceRange}
                      labels={filterLabels}
                    />
                  </form>
                  <div className="px-4 pb-4">
                    <RouteFilterClearLink
                      href={clearFiltersUrl}
                      label={t("filters.clear_button")}
                    />
                  </div>
                </div>
              </aside>
              <div className="space-y-4">
                {trips.length > 0 ? (
                  trips.map((trip) => (
                    <TripRowCard
                      key={trip.trip_id}
                      trip={trip}
                      date={date}
                      locale={locale}
                    />
                  ))
                ) : (
                  <FeedbackEmpty
                    title={t("no_trips.title")}
                    description={t("no_trips.description")}
                    action={
                      hasActiveFilters ? (
                        <Link href={clearFiltersUrl} className="ksb-btn-secondary px-5 text-sm">
                          {t("no_trips.clear_filters_button")}
                        </Link>
                      ) : null
                    }
                  />
                )}
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="ksb-section">
          <div className="mx-auto max-w-lg px-4 text-center">
            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-panel">
              <CalendarX className="h-9 w-9 text-muted" aria-hidden="true" />
            </div>
            <h2 className="ksb-heading-md mb-3 text-ink">{t("no_trips.title")}</h2>
            <p className="mb-8 leading-relaxed text-muted">
              {t("no_trips.description")}
            </p>
            <a href="#search-section" className="ksb-btn-secondary px-6">
              {t("no_trips.research_button")}
            </a>
          </div>
        </section>
      )}
      <RouteOverviewSection
        t={tSeo}
        routeName={route.name}
        intro={seoDescription}
        facts={overviewFacts}
        contentHtml={route.content}
      />
      <RouteStopsSection
        t={tSeo}
        routeName={route.name}
        destination={destination}
        pickups={pickups}
        dropoffs={dropoffs}
      />
      <RouteFaqSection t={tSeo} routeName={route.name} items={faqItems} />
      <RelatedRoutesSection
        t={tSeo}
        tRoute={t}
        routes={relatedRoutes(route, allRoutes)}
        routesIndexHref={routesIndexHref}
        locale={locale}
        contactLabel={tCommon("contact_price")}
      />
      {trips.length > 0 ? (
        <MobileStickyBookingBar lowestPrice={lowestPrice} locale={locale} />
      ) : null}
    </main>
  );
}
