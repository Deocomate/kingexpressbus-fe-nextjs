export { getSiteUrl, toAbsoluteUrl } from "@/lib/seo/site-url";
export {
  buildPageMetadata,
  SITE_NAME,
  DEFAULT_OG_IMAGE,
} from "@/lib/seo/build-page-metadata";
export { JsonLd } from "@/lib/seo/json-ld";
export {
  buildOrganizationWebsiteJsonLd,
  buildBreadcrumbJsonLd,
  buildHotelJsonLd,
  buildTourJsonLd,
  buildRouteJsonLd,
  buildFaqJsonLd,
} from "@/lib/seo/structured-data";
export {
  formatRouteDuration,
  googleMapsSearchUrl,
  groupRoutesByOrigin,
  relatedRoutes,
  shortTime,
  splitRouteStops,
  summarizeTrips,
} from "@/lib/seo/route-seo";
