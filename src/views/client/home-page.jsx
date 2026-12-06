import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Armchair,
  BadgeCheck,
  Bus,
  Clock,
  CreditCard,
  Headset,
  MapPinned,
  Sparkles,
  Ticket,
} from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { listProvinces, listRoutes } from "@/services/booking-api";
import { getWebProfile } from "@/services/client-api";
import { SearchBar } from "@/components/client/search/search-bar";
import { DestinationMosaic } from "@/components/client/home/destination-mosaic";
import { RouteTile } from "@/components/client/route/route-card";
import { SectionHeader } from "@/components/client/ui/section-header";
import { IconFeature } from "@/components/client/ui/icon-feature";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";
import { buildPageMetadata } from "@/lib/seo";

const POPULAR_ROUTES_LIMIT = 8;
const HERO_IMAGE = "/assets/client/images/city_imgs/sapa.jpg";
const FLEET_IMAGE = "/assets/client/images/kingexpressbus/cabin/1.jpg";
const FLEET_IMAGE_SECONDARY = "/assets/client/images/kingexpressbus/cabin_double/2.jpg";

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
  const [t, provinces, routes] = await Promise.all([
    getTranslations("client"),
    listProvinces(),
    listRoutes(),
  ]);
  const popularRoutes = routes.slice(0, POPULAR_ROUTES_LIMIT);
  const routesIndexHref = localePath(locale, CLIENT_ROUTES.routesIndex);

  const advantages = [
    { icon: Ticket, title: t("home_page.advantages.item_1_title"), desc: t("home_page.advantages.item_1_desc") },
    { icon: BadgeCheck, title: t("home_page.advantages.item_2_title"), desc: t("home_page.advantages.item_2_desc") },
    { icon: Headset, title: t("home_page.advantages.item_3_title"), desc: t("home_page.advantages.item_3_desc") },
  ];
  const services = [
    { icon: Armchair, title: t("home.default_services.item_1_title"), desc: t("home.default_services.item_1_description") },
    { icon: Sparkles, title: t("home.default_services.item_2_title"), desc: t("home.default_services.item_2_description") },
    { icon: Headset, title: t("home.default_services.item_3_title"), desc: t("home.default_services.item_3_description") },
  ];
  const steps = [
    { icon: MapPinned, title: t("home_page.steps.item_1_title"), desc: t("home_page.steps.item_1_desc") },
    { icon: Bus, title: t("home_page.steps.item_2_title"), desc: t("home_page.steps.item_2_desc") },
    { icon: CreditCard, title: t("home_page.steps.item_3_title"), desc: t("home_page.steps.item_3_desc") },
  ];
  const routeLabels = {
    priceFrom: t("home_page.popular_routes.price_from"),
    contact: t("common.contact"),
    updating: t("booking.common.updating"),
  };

  return (
    <main>
      {/* Hero + search */}
      <section className="ksb-hero ksb-home-hero relative z-elevated overflow-visible">
        <div className="ksb-hero-media-wrapper">
          <div
            className="ksb-hero-media"
            style={{ backgroundImage: `url('${HERO_IMAGE}')` }}
          />
          <div
            className="absolute -left-32 top-10 h-96 w-96 rounded-full bg-brand-500/15 blur-3xl"
            aria-hidden="true"
          />
        </div>
        <div className="ksb-home-hero-body">
          <div className="ksb-home-hero-main">
            <div className="max-w-3xl text-white">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur">
                <Sparkles className="h-3.5 w-3.5 text-brand-400" aria-hidden="true" />
                {t("home_page.hero.badge")}
              </span>
              <h1 className="ksb-heading-xl mt-5">
                {t("home_page.hero.title_line_1")}{" "}
                <span className="block text-brand-400">
                  {t("home_page.hero.title_line_2")}
                </span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-white/80 md:text-lg md:leading-8">
                {t("home_page.hero.description")}
              </p>
            </div>
            <div className="ksb-hero-search mt-8 md:mt-10">
              <SearchBar locale={locale} provinces={provinces} />
            </div>
          </div>
          <div className="ksb-home-hero-features lg:grid-cols-3">
            {advantages.map((item) => (
              <IconFeature
                key={item.title}
                icon={item.icon}
                title={item.title}
                description={item.desc}
                variant="glass"
              />
            ))}
          </div>
        </div>
      </section>

      {/* Popular routes */}
      <section className="ksb-section">
        <div className="ksb-container">
          <SectionHeader
            eyebrow={t("home_page.popular_routes.label")}
            title={t("home_page.popular_routes.title")}
            description={t("home.popular_routes.description")}
            action={
              <Link href={routesIndexHref} className="ksb-btn-secondary px-5 text-sm">
                {t("home_page.popular_routes.view_all")}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            }
          />
          {popularRoutes.length > 0 ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {popularRoutes.map((route, index) => (
                <RouteTile
                  key={route.id}
                  route={route}
                  href={`${routesIndexHref}/${route.slug}`}
                  locale={locale}
                  labels={routeLabels}
                  priority={index < 4}
                />
              ))}
            </div>
          ) : (
            <p className="rounded-panel border border-dashed border-line-strong bg-surface p-8 text-center text-muted">
              {t("home_page.popular_routes.empty")}
            </p>
          )}
        </div>
      </section>

      {/* Fleet & services */}
      <section className="ksb-section bg-surface">
        <div className="ksb-container grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <div className="relative">
            <div className="relative aspect-[4/3] overflow-hidden rounded-hero shadow-lift">
              <Image
                src={FLEET_IMAGE}
                alt={t("home.bus_highlights.title")}
                fill
                sizes="(min-width: 1024px) 560px, 100vw"
                className="object-cover"
              />
            </div>
            <div className="absolute -bottom-6 -right-2 hidden w-48 overflow-hidden rounded-panel border-4 border-surface shadow-lift sm:block md:w-56">
              <div className="relative aspect-[4/3]">
                <Image
                  src={FLEET_IMAGE_SECONDARY}
                  alt=""
                  fill
                  sizes="224px"
                  className="object-cover"
                />
              </div>
            </div>
            <div className="absolute -left-2 top-6 hidden items-center gap-3 rounded-panel bg-surface px-4 py-3 shadow-lift sm:flex">
              <span className="ksb-icon-tile h-10 w-10">
                <Clock className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-sm font-bold text-ink">
                {t("home_page.advantages.item_3_title")}
              </span>
            </div>
          </div>
          <div>
            <SectionHeader
              className="mb-6 md:mb-8"
              eyebrow={t("home.bus_highlights.title")}
              title={t("home.service_highlights.title")}
              description={t("home.service_highlights.description")}
            />
            <div className="grid gap-3">
              {services.map((item) => (
                <IconFeature
                  key={item.title}
                  icon={item.icon}
                  title={item.title}
                  description={item.desc}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Booking steps */}
      <section className="ksb-section">
        <div className="ksb-container">
          <SectionHeader
            align="center"
            eyebrow={t("home_page.steps.label")}
            title={t("home_page.steps.title")}
            description={t("home_page.steps.description")}
          />
          <ol className="grid gap-5 md:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step.title} className="ksb-panel relative overflow-hidden p-6 md:p-7">
                <span
                  className="absolute right-5 top-3 font-numeric text-6xl font-extrabold text-panel"
                  aria-hidden="true"
                >
                  0{index + 1}
                </span>
                <span className="ksb-icon-tile relative">
                  <step.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="relative mt-5 text-lg font-extrabold text-ink">
                  {step.title}
                </h3>
                <p className="relative mt-2 text-sm leading-6 text-muted">
                  {step.desc}
                </p>
              </li>
            ))}
          </ol>
          <div className="mt-10 flex justify-center">
            <Link href={routesIndexHref} className="ksb-btn-primary px-7 text-sm">
              <Ticket className="h-4 w-4" aria-hidden="true" />
              {t("home_page.cta.primary_button")}
            </Link>
          </div>
        </div>
      </section>

      {/* Destinations */}
      <section className="ksb-section bg-surface">
        <div className="ksb-container">
          <SectionHeader
            eyebrow={t("home_page.destinations.label")}
            title={t("home_page.destinations.title")}
            description={t("home_page.destinations.description")}
            action={
              <Link href={routesIndexHref} className="ksb-btn-secondary px-5 text-sm">
                {t("home_page.destinations.view_all")}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            }
          />
          <DestinationMosaic href={routesIndexHref} />
        </div>
      </section>
    </main>
  );
}
