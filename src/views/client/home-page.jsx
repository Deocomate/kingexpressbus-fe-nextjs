import Link from "next/link";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { listOffices, listProvinces, listRoutes } from "@/services/booking-api";
import { getWebProfile } from "@/services/client-api";
import { SearchBar } from "@/components/client/search/search-bar";
import { DestinationStrip } from "@/components/client/home/destination-strip";
import { FleetPair } from "@/components/client/home/fleet-pair";
import { VietnamMap } from "@/components/client/home/vietnam-map";
import { TryList } from "@/components/client/home/try-list";
import { PhotoMosaic } from "@/components/client/photos/photo-mosaic";
import { RouteBoard } from "@/components/client/route/route-board";
import { PageHero } from "@/components/client/ui/page-hero";
import { SectionHeader } from "@/components/client/ui/section-header";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";
import { buildPageMetadata } from "@/lib/seo";
import { buildMapCities } from "@/utils/vietnam-map";

const POPULAR_ROUTES_LIMIT = 8;
const HERO_IMAGE = "/assets/client/images/kingexpressbus/cabin/3.jpg";

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const [t, webProfile] = await Promise.all([
    getTranslations({ locale, namespace: "client.home" }),
    getWebProfile().catch(() => ({})),
  ]);
  return buildPageMetadata({
    title: t("meta_title") || t("meta.title_default"),
    description: webProfile.description || t("meta.description_default"),
    locale,
    path: CLIENT_ROUTES.home,
    images: webProfile.logo_url || undefined,
  });
}

export default async function ClientHomePage({ params }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, provinces, routes, offices, webProfile] = await Promise.all([
    getTranslations("client"),
    listProvinces(),
    listRoutes(),
    listOffices().catch(() => []),
    getWebProfile().catch(() => ({})),
  ]);
  const mapCities = buildMapCities(offices, webProfile.address);
  const popularRoutes = routes.slice(0, POPULAR_ROUTES_LIMIT);
  const routesIndexHref = localePath(locale, CLIENT_ROUTES.routesIndex);

  return (
    <main>
      <PageHero
        size="lg"
        title={t("home_page.hero.title")}
        image={HERO_IMAGE}
        imageAlt={t("home_page.hero.image_alt")}
      >
        <SearchBar locale={locale} provinces={provinces} />
      </PageHero>

      <section className="ksb-section">
        <div className="ksb-container">
          <SectionHeader
            title={t("home_page.popular_routes.title")}
            action={
              <Link href={routesIndexHref} className="ksb-link">
                {t("home_page.popular_routes.view_all", { count: routes.length })}
              </Link>
            }
          />
          {popularRoutes.length > 0 ? (
            <RouteBoard
              routes={popularRoutes}
              baseHref={routesIndexHref}
              locale={locale}
              labels={{
                priceFrom: t("home_page.popular_routes.price_from"),
                contact: t("common.contact"),
                updating: t("booking.common.updating"),
              }}
            />
          ) : (
            <p className="text-muted">{t("home_page.popular_routes.empty")}</p>
          )}
        </div>
      </section>

      <section className="ksb-section pt-0 md:pt-0">
        <div className="ksb-container">
          <SectionHeader title={t("home_page.destinations.title")} />
          <DestinationStrip
            routes={routes}
            provinces={provinces}
            baseHref={routesIndexHref}
          />
        </div>
      </section>

      <section className="ksb-section pt-0 md:pt-0">
        <div className="ksb-container">
          <SectionHeader title={t("home_page.fleet.title")} />
          <FleetPair />
        </div>
      </section>

      <section className="ksb-section pt-0 md:pt-0">
        <div className="ksb-container">
          <SectionHeader title={t("photos.on_the_way")} />
          <PhotoMosaic routes={routes} provinces={provinces} baseHref={routesIndexHref} />
        </div>
      </section>

      {mapCities.length > 0 ? (
        <section className="ksb-section pt-0 md:pt-0">
          <div className="ksb-container">
            <SectionHeader
              title={t("home_page.network.title")}
              action={
                <Link href={localePath(locale, CLIENT_ROUTES.contact)} className="ksb-link">
                  {t("home_page.network.view_all")}
                </Link>
              }
            />
            <VietnamMap cities={mapCities} />
          </div>
        </section>
      ) : null}

      <section className="ksb-section pt-0 md:pt-0">
        <div className="ksb-container">
          <SectionHeader title={t("home_page.try_list.title")} />
          <TryList routes={routes} provinces={provinces} baseHref={routesIndexHref} />
        </div>
      </section>
    </main>
  );
}
