import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Clock, Route as RouteIcon } from "lucide-react";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";
import { formatRouteDuration } from "@/lib/seo/route-seo";
const FALLBACK_THUMBNAIL = "/assets/client/images/city_imgs/sapa.jpg";
const POPULAR_ROUTES_LIMIT = 4;

/**
 * Popular routes section. Sorted by trip_count when available.
 */
export function AboutPopularRoutesSection({ t, routes, locale }) {
  const popularRoutes = routes.slice(0, POPULAR_ROUTES_LIMIT);
  const routesIndexHref = localePath(locale, CLIENT_ROUTES.routesIndex);
  return (
    <section className="ksb-section bg-white px-4">
      <div className="ksb-container">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="ksb-section-label">
              {t("about_page.popular_routes.label")}
            </p>
            <h2 className="text-balance mt-2 font-display text-3xl font-extrabold text-ink md:text-4xl">
              {t("about_page.popular_routes.title")}
            </h2>
          </div>
          <Link
            href={routesIndexHref}
            className="ksb-btn-secondary px-4 text-sm"
          >
            {t("about_page.popular_routes.view_all")}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          {popularRoutes.length > 0 ? (
            popularRoutes.map((route) => (
              <Link
                key={route.id}
                href={`${routesIndexHref}/${route.slug}`}
                className="about-route-row group grid overflow-hidden sm:grid-cols-[164px_1fr]"
              >
                <div className="relative min-h-40 overflow-hidden">
                  {" "}
                  <Image src={route.thumbnail_url || FALLBACK_THUMBNAIL} alt={route.name} fill sizes="(min-width: 1024px) 20vw, (min-width: 640px) 164px, 100vw" className="h-full w-full object-cover" />
                </div>
                <div className="grid gap-4 p-5 md:grid-cols-[1fr_auto] md:items-center">
                  <div className="min-w-0">
                    <h3 className="line-clamp-2 text-lg font-extrabold text-ink">
                      {route.name}
                    </h3>
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted">
                      <span className="inline-flex items-center gap-2">
                        <Clock
                          className="h-4 w-4 text-primary-600"
                          aria-hidden="true"
                        />
                        {formatRouteDuration(route.duration) || t("booking.common.updating")}
                      </span>
                      {route.distance_km ? (
                        <span className="inline-flex items-center gap-2">
                          <RouteIcon
                            className="h-4 w-4 text-primary-600"
                            aria-hidden="true"
                          />
                          {route.distance_km} km
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <div className="border-t border-line pt-4 md:border-l md:border-t-0 md:pl-5 md:pt-0">
                    <p className="text-xs font-semibold uppercase tracking-[0.04em] text-muted">
                      {t("about_page.popular_routes.price_from")}
                    </p>
                    <p className="mt-1 whitespace-nowrap font-display text-xl font-extrabold text-primary-700">
                      {route.price_default > 0
                        ? `${route.price_default.toLocaleString("vi-VN")}đ`
                        : t("common.contact")}
                    </p>
                  </div>
                </div>
              </Link>
            ))
          ) : (
            <p className="col-span-full rounded-lg border border-dashed border-line-strong bg-white p-8 text-center text-muted">
              {t("about_page.popular_routes.empty")}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
