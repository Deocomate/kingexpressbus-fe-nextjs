import Link from "next/link";
import { Globe2, MapPinned } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { listProvinces, listRoutes } from "@/services/booking-api";
import { SearchBar } from "@/components/client/search/search-bar";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";
import { RouteListCard } from "@/components/client/route/route-card";
import { PageHero } from "@/components/client/ui/page-hero";
import { SectionHeader } from "@/components/client/ui/section-header";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "client.routes.index" });
  return buildPageMetadata({
    title: t("meta_title"),
    description: t("meta_description"),
    locale,
    path: CLIENT_ROUTES.routesIndex,
  });
}

function provinceName(provinces, id) {
  return provinces.find((p) => p.id === id)?.name ?? null;
}

function ChipLink({ href, active, children }) {
  return (
    <Link
      href={href}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-semibold transition ${
        active
          ? "border-ink bg-ink text-white"
          : "border-line bg-surface text-muted hover:border-line-strong hover:text-ink"
      }`}
    >
      {children}
    </Link>
  );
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
  const popularRoutes = [...filteredRoutes]
    .sort((a, b) => b.priority - a.priority)
    .slice(0, 8);
  const quickSuggestions = [...routes]
    .sort((a, b) => b.priority - a.priority)
    .slice(0, 6);
  const routesIndexHref = localePath(locale, CLIENT_ROUTES.routesIndex);

  const routeLabels = {
    from: t("routes.index.from"),
    cta: t("routes.index.cta_button"),
    contact: t("common.contact_price"),
    notAvailable: t("common.not_available"),
  };

  return (
    <main>
      <PageHero
        size="lg"
        eyebrow={t("routes.index.badge")}
        title={t("routes.index.hero_title")}
        description={t("routes.index.hero_subtitle")}
        breadcrumbs={[
          { label: t("nav.home"), href: localePath(locale, CLIENT_ROUTES.home) },
          { label: t("nav.routes") },
        ]}
      >
        <SearchBar locale={locale} provinces={provinces} />
        {quickSuggestions.length > 0 ? (
          <div className="-mx-4 mt-5 flex items-center gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <span className="mr-1 shrink-0 text-sm font-semibold text-white/70">
              {t("routes.index.popular_searches")}
            </span>
            {quickSuggestions.map((route) => (
              <Link
                key={route.id}
                href={`${routesIndexHref}/${route.slug}`}
                className="inline-flex shrink-0 items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
              >
                <MapPinned className="h-3.5 w-3.5 text-brand-400" aria-hidden="true" />
                {route.name}
              </Link>
            ))}
          </div>
        ) : null}
      </PageHero>

      <section className="ksb-section">
        <div className="ksb-container">
          <SectionHeader
            eyebrow={t("routes.index.popular_highlight")}
            title={t("routes.index.popular_title")}
            description={t("routes.index.popular_subtitle")}
          />

          {provincesWithRoutes.length > 0 ? (
            <div className="-mx-4 mb-8 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <ChipLink href={routesIndexHref} active={!selectedProvince}>
                <Globe2 className="h-4 w-4" aria-hidden="true" />
                {t("routes.index.all_provinces")}
              </ChipLink>
              {provincesWithRoutes.map((province) => (
                <ChipLink
                  key={province.id}
                  href={`${routesIndexHref}?province=${province.id}`}
                  active={selectedProvince === province.id}
                >
                  {province.name}
                </ChipLink>
              ))}
            </div>
          ) : null}

          {popularRoutes.length > 0 ? (
            <div className="space-y-4">
              {popularRoutes.map((route, index) => (
                <RouteListCard
                  key={route.id}
                  route={route}
                  href={`${routesIndexHref}/${route.slug}`}
                  locale={locale}
                  labels={routeLabels}
                  priority={index === 0}
                  originName={provinceName(provinces, route.province_start_id)}
                  destinationName={provinceName(provinces, route.province_end_id)}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-panel border border-dashed border-line-strong bg-surface px-6 py-12 text-center">
              <p className="text-sm text-muted md:text-base">
                {t("routes.index.empty")}
              </p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
