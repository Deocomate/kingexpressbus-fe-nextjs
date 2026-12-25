import Link from "next/link";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { listProvinces, listRoutes } from "@/services/booking-api";
import { SearchBar } from "@/components/client/search/search-bar";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";
import { DestinationGrid } from "@/components/client/photos/destination-grid";
import { RouteBoard } from "@/components/client/route/route-board";
import { PageHero } from "@/components/client/ui/page-hero";
import { FeedbackEmpty } from "@/components/client/ui/feedback-state";
import { SectionHeader } from "@/components/client/ui/section-header";
import { cn } from "@/utils/cn";
import { photoSrc } from "@/utils/place-covers";
import { buildPageMetadata, groupRoutesByOrigin } from "@/lib/seo";

const META_EXAMPLE_ROUTES = 4;
const BOARD_ROUTES = 12;
const HERO_IMAGE = photoSrc("ha-long-ti-top");

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const [t, routes] = await Promise.all([
    getTranslations({ locale, namespace: "client.routes.index" }),
    listRoutes().catch(() => []),
  ]);
  const examples = [...routes]
    .sort((a, b) => b.priority - a.priority)
    .slice(0, META_EXAMPLE_ROUTES)
    .map((route) => route.name)
    .join(", ");
  return buildPageMetadata({
    title: t("meta_title"),
    description: t("meta_description", { count: routes.length, examples }),
    locale,
    path: CLIENT_ROUTES.routesIndex,
  });
}

export default async function RoutesIndexPage({ params, searchParams }) {
  const { locale } = await params;
  const { province: provinceParam } = await searchParams;
  setRequestLocale(locale);
  const selectedProvince = provinceParam ? Number(provinceParam) : null;

  const [t, provinces, routes] = await Promise.all([
    getTranslations("client"),
    listProvinces(),
    listRoutes(),
  ]);

  const provincesWithRoutes = provinces.filter((p) =>
    routes.some((r) => r.province_start_id === p.id),
  );
  const filteredRoutes = selectedProvince
    ? routes.filter((r) => r.province_start_id === selectedProvince)
    : routes;
  const boardRoutes = [...filteredRoutes].sort((a, b) => b.priority - a.priority);
  const routesIndexHref = localePath(locale, CLIENT_ROUTES.routesIndex);
  // Plain-link directory of every route: keeps each route page one click
  // from this hub for both visitors and crawlers.
  const routeGroups = groupRoutesByOrigin(routes, provinces);

  const tabs = [
    { id: null, name: t("routes.index.all_provinces"), href: routesIndexHref },
    ...provincesWithRoutes.map((province) => ({
      id: province.id,
      name: province.name,
      href: `${routesIndexHref}?province=${province.id}`,
    })),
  ];

  return (
    <main>
      <PageHero title={t("routes.index.hero_title")} image={HERO_IMAGE}>
        <SearchBar locale={locale} provinces={provinces} />
      </PageHero>

      <section className="ksb-section pt-8 md:pt-10">
        <div className="ksb-container">
          <nav
            aria-label={t("routes.index.from_label")}
            className="ksb-scroll-row mb-6 items-center gap-6"
          >
            <span className="shrink-0 text-muted">{t("routes.index.from_label")}</span>
            {tabs.map((tab) => (
              <Link
                key={tab.id ?? "all"}
                href={tab.href}
                scroll={false}
                aria-current={selectedProvince === tab.id ? "true" : undefined}
                className={cn("ksb-tab", selectedProvince === tab.id && "ksb-tab--active")}
              >
                {tab.name}
              </Link>
            ))}
          </nav>

          {boardRoutes.length > 0 ? (
            <RouteBoard
              key={selectedProvince ?? "all"}
              routes={boardRoutes}
              initialCount={BOARD_ROUTES}
              baseHref={routesIndexHref}
              locale={locale}
              labels={{
                priceFrom: t("home_page.popular_routes.price_from"),
                contact: t("common.contact_price"),
                updating: t("common.not_available"),
                showAll: t("routes.index.show_all", { count: boardRoutes.length }),
              }}
            />
          ) : (
            <FeedbackEmpty title={t("routes.index.empty")} />
          )}
        </div>
      </section>

      <section className="ksb-section pt-0 md:pt-0">
        <div className="ksb-container">
          <SectionHeader title={t("photos.by_destination")} />
          <DestinationGrid routes={routes} provinces={provinces} baseHref={routesIndexHref} />
        </div>
      </section>

      {routeGroups.length > 0 ? (
        <section className="ksb-section border-t border-line">
          <div className="ksb-container">
            <SectionHeader title={t("routes.index.all_routes_title")} />
            <div className="gap-10 sm:columns-2 lg:columns-3">
              {routeGroups.map(({ province, routes: groupRoutes }) => (
                <div key={province.id} className="mb-8 break-inside-avoid">
                  <h3 className="font-sans text-lg font-semibold">
                    {t("routes.index.from_province", { province: province.name })}
                  </h3>
                  <ul className="mt-1">
                    {groupRoutes.map((route) => (
                      <li key={route.id}>
                        <Link
                          href={`${routesIndexHref}/${route.slug}`}
                          className="inline-flex min-h-[32px] items-center underline-offset-4 hover:underline"
                        >
                          {t("route_show.h1", { name: route.name })}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </main>
  );
}
