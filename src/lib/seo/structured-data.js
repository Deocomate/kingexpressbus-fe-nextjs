import { CLIENT_ROUTES, localePath } from "@/services/client-routes";
import { getSiteUrl, toAbsoluteUrl } from "@/lib/seo/site-url";
import { SITE_NAME } from "@/lib/seo/build-page-metadata";
import { googleMapsSearchUrl } from "@/lib/seo/route-seo";

/**
 * Organization + WebSite graph from public web profile.
 * @param {object} webProfile
 * @param {string} locale
 * @param {string|null} [officeMapUrl] exact map link of the main office
 */
export function buildOrganizationWebsiteJsonLd(webProfile, locale, officeMapUrl) {
  const siteUrl = getSiteUrl();
  const name = webProfile?.title || SITE_NAME;
  const logo = toAbsoluteUrl(
    webProfile?.logo_url || "/assets/client/images/web-information/logo.jpg",
  );
  const sameAs = [webProfile?.facebook_url, webProfile?.zalo_url].filter(Boolean);

  const telephone = webProfile?.hotline || webProfile?.phone || undefined;
  const mapUrl = officeMapUrl ?? googleMapsSearchUrl(name, webProfile?.address);

  // LocalBusiness is an Organization that also has a physical office, which
  // lets search engines attach the address, phone and map to the brand.
  const organization = {
    "@type": "LocalBusiness",
    "@id": `${siteUrl}/#organization`,
    name,
    url: siteUrl,
    description: webProfile?.description || undefined,
    logo: logo
      ? {
          "@type": "ImageObject",
          url: logo,
        }
      : undefined,
    image: logo || undefined,
    email: webProfile?.email || undefined,
    telephone,
    address: webProfile?.address
      ? {
          "@type": "PostalAddress",
          streetAddress: webProfile.address,
          addressCountry: "VN",
        }
      : undefined,
    hasMap: webProfile?.address ? mapUrl : undefined,
    areaServed: { "@type": "Country", name: "Vietnam" },
    contactPoint: telephone
      ? {
          "@type": "ContactPoint",
          telephone,
          contactType: "customer service",
          areaServed: "VN",
          availableLanguage: ["Vietnamese", "English"],
        }
      : undefined,
    sameAs: sameAs.length ? sameAs : undefined,
  };

  const website = {
    "@type": "WebSite",
    "@id": `${siteUrl}/#website`,
    name,
    url: siteUrl,
    inLanguage: locale === "en" ? "en" : "vi",
    publisher: { "@id": `${siteUrl}/#organization` },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${siteUrl}${localePath(locale, CLIENT_ROUTES.search)}?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };

  return {
    "@context": "https://schema.org",
    "@graph": [organization, website],
  };
}

/**
 * @param {{ name: string, items: { name: string, path: string }[], locale: string }} opts
 */
export function buildBreadcrumbJsonLd({ name, items, locale }) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    name,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${siteUrl}${localePath(locale, item.path)}`,
    })),
  };
}

/**
 * @param {object} hotel
 * @param {string} locale
 * @param {string} path - unprefixed path e.g. /khach-san/slug
 */
export function buildHotelJsonLd(hotel, locale, path) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "Hotel",
    name: hotel.name,
    description: hotel.short_description || undefined,
    url: `${siteUrl}${localePath(locale, path)}`,
    image: toAbsoluteUrl(hotel.thumbnail_url) || undefined,
    address: hotel.address
      ? {
          "@type": "PostalAddress",
          streetAddress: hotel.address,
        }
      : undefined,
  };
}

/**
 * @param {object} tour
 * @param {string} locale
 * @param {string} path
 */
export function buildTourJsonLd(tour, locale, path) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    name: tour.name,
    description: tour.short_description || undefined,
    url: `${siteUrl}${localePath(locale, path)}`,
    image: toAbsoluteUrl(tour.thumbnail_url) || undefined,
    touristType: "Sightseeing",
  };
}

function busStop(stop, fallbackName) {
  if (!stop && !fallbackName) return undefined;
  if (!stop) return { "@type": "BusStop", name: fallbackName };
  return {
    "@type": "BusStop",
    name: stop.name,
    address: stop.address
      ? {
          "@type": "PostalAddress",
          streetAddress: stop.address,
          addressLocality: stop.district_name || undefined,
          addressRegion: stop.province_name || undefined,
          addressCountry: "VN",
        }
      : undefined,
    hasMap:
      googleMapsSearchUrl(
        stop.name,
        stop.address && stop.address !== stop.name ? stop.address : null,
        stop.province_name,
      ) || undefined,
  };
}

/**
 * Route page BusTrip. Prices come from the day's trips when available
 * (AggregateOffer), otherwise from the route's default price.
 *
 * @param {object} opts
 * @param {object} opts.route
 * @param {string} opts.locale
 * @param {string} opts.path
 * @param {string} opts.name - keyword name, e.g. "Xe giường nằm Hà Nội - Sapa"
 * @param {string} [opts.description]
 * @param {string | null} [opts.originName]
 * @param {string | null} [opts.destinationName]
 * @param {{ pickups: object[], dropoffs: object[] }} [opts.stops]
 * @param {{ count: number, lowPrice: number, highPrice: number }} [opts.tripSummary]
 */
export function buildRouteJsonLd({
  route,
  locale,
  path,
  name,
  description,
  originName,
  destinationName,
  stops,
  tripSummary,
}) {
  const siteUrl = getSiteUrl();
  const url = `${siteUrl}${localePath(locale, path)}`;
  let offers;
  if (tripSummary?.lowPrice > 0) {
    offers = {
      "@type": "AggregateOffer",
      lowPrice: tripSummary.lowPrice,
      highPrice: tripSummary.highPrice,
      offerCount: tripSummary.count,
      priceCurrency: "VND",
      availability: "https://schema.org/InStock",
      url,
    };
  } else if (route.price_default > 0) {
    offers = {
      "@type": "Offer",
      price: route.price_default,
      priceCurrency: "VND",
      availability: "https://schema.org/InStock",
      url,
    };
  }
  return {
    "@context": "https://schema.org",
    "@type": "BusTrip",
    name,
    description: description || undefined,
    url,
    image: toAbsoluteUrl(route.thumbnail_url) || undefined,
    provider: { "@id": `${siteUrl}/#organization` },
    departureBusStop: busStop(stops?.pickups?.[0], originName),
    arrivalBusStop: busStop(stops?.dropoffs?.at(-1), destinationName),
    offers,
  };
}

/**
 * FAQPage from the same question/answer pairs rendered on the page.
 * @param {{ question: string, answer: string }[]} items
 */
export function buildFaqJsonLd(items) {
  if (!items?.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}
