import { notFound } from "next/navigation";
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
import { TripBrowser } from "@/components/client/search/trip-browser";
import { TripRowCard } from "@/components/client/trip/trip-row-card";
import { MobileStickyBookingBar } from "@/components/client/layout/mobile-sticky-booking-bar";
import { DateStrip } from "@/components/client/search/date-strip";
import { KmStone } from "@/components/client/ui/km-stone";
import { PageHero } from "@/components/client/ui/page-hero";
import { SectionHeader } from "@/components/client/ui/section-header";
import { PhotoRow } from "@/components/client/photos/photo-row";
import { FeedbackEmpty } from "@/components/client/ui/feedback-state";
import { PLACE_PHOTOS, routeDestination } from "@/utils/place-covers";
import { filtersFromParams } from "@/utils/trip-filters";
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

  // Light view of each trip for the browser-side filters; rows stay server-rendered.
  const tripItems = allTrips.map((trip) => ({
    id: trip.trip_id,
    start: String(trip.start_time),
    price: trip.effective_price ?? trip.price,
    bus: trip.bus_name,
    services: Array.isArray(trip.bus_services) ? trip.bus_services : [],
    bookable: trip.available_seats > 0 && !trip.is_blocked && !trip.is_booking_closed,
  }));
  const lowestPrice = tripItems.length
    ? Math.min(...tripItems.map((item) => item.price))
    : 0;
  const showHref = `${localePath(locale, CLIENT_ROUTES.routesIndex)}/${slug}`;
  const dateLabel = formatIsoDate(date);
  const placePhotos = PLACE_PHOTOS[routeDestination(route.slug)];
  const [tPhotos, tNav, tRoutes, tCommon] = await Promise.all([
    getTranslations("client.photos"),
    getTranslations("client.nav"),
    getTranslations("client.home_page"),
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
          title={keywordName}
          description={[
            durationText,
            priceText ? t("price_from", { price: priceText }) : t("price_contact"),
          ]
            .filter(Boolean)
            .join(" · ")}
          aside={
            route.distance_km ? <KmStone km={route.distance_km} size="lg" className="hidden sm:inline-flex" /> : null
          }
          breadcrumbs={[
            { label: tNav("home"), href: localePath(locale, CLIENT_ROUTES.home) },
            { label: tNav("routes"), href: routesIndexHref },
            { label: keywordName },
          ]}
        >
          <SearchBar
            locale={locale}
            provinces={provinces}
            initialOriginId={route.province_start_id}
            initialDestinationId={route.province_end_id}
            initialDate={date}
            initialReturnDate={returnDate}
            submitLabel={t("search_submit_label")}
            collapsible
          />
        </PageHero>
      </div>

      <section id="availabilities" className="scroll-mt-20 pb-12 pt-4 md:pb-16 md:pt-8">
        <div className="ksb-container">
          <h2 className="sr-only">{t("results_title")}</h2>
          <div className="lg:mb-6">
          <DateStrip
            selectedDate={date}
            today={todayIso()}
            locale={locale}
            hrefFor={(iso) => `${showHref}?date=${iso}`}
          />
          </div>

          {tripItems.length > 0 ? (
            <TripBrowser
              items={tripItems}
              rows={Object.fromEntries(
                allTrips.map((trip) => [
                  trip.trip_id,
                  <TripRowCard key={trip.trip_id} trip={trip} date={date} locale={locale} />,
                ]),
              )}
              initialFilters={filtersFromParams(sp)}
              date={date}
              locale={locale}
            />
          ) : (
            <div className="py-10">
              <FeedbackEmpty
                title={t("no_trips.title")}
                description={t("no_trips.description")}
              />
            </div>
          )}
        </div>
      </section>
      {placePhotos ? (
        <section className="ksb-section border-t border-line">
          <div className="ksb-container">
            <SectionHeader title={tPhotos("place_title", { place: destination })} />
            <PhotoRow photos={placePhotos} />
          </div>
        </section>
      ) : null}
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
        routes={relatedRoutes(route, allRoutes)}
        routesIndexHref={routesIndexHref}
        locale={locale}
        labels={{
          priceFrom: tRoutes("popular_routes.price_from"),
          contact: tCommon("contact_price"),
          updating: tCommon("not_available"),
        }}
      />
      {tripItems.length > 0 ? (
        <MobileStickyBookingBar lowestPrice={lowestPrice} locale={locale} />
      ) : null}
    </main>
  );
}
