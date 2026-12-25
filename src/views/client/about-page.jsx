import Image from "next/image";
import Link from "next/link";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { listOffices, listProvinces, listRoutes } from "@/services/booking-api";
import { getWebProfile } from "@/services/client-api";
import { RoadFromHanoi } from "@/components/client/about/road-from-hanoi";
import { FleetPair } from "@/components/client/home/fleet-pair";
import { PhotoRow } from "@/components/client/photos/photo-row";
import { ContactNumberLink } from "@/components/client/ui/contact-number";
import { InfoTip } from "@/components/client/ui/info-tip";
import { SectionHeader } from "@/components/client/ui/section-header";
import { buildPageMetadata } from "@/lib/seo";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";
import { getContactNumbers } from "@/utils/contact-numbers";
import { mainOfficeUrl, mapEmbedUrl, mapsSearchUrl } from "@/utils/stop-map";

const FOUNDING_YEAR = 2017;
const PHOTOS = ["ha-giang-ma-pi-leng", "ninh-binh-tam-coc", "hue-dai-noi"];

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "client.about" });
  return buildPageMetadata({
    title: t("meta.title"),
    description: t("meta.description"),
    locale,
    path: CLIENT_ROUTES.about,
  });
}

/** Only facts we can back with live data (routes, places, address) go here. */
export default async function AboutPage({ params }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, tCommon, provinces, routes, webProfile, offices] = await Promise.all([
    getTranslations("client.about"),
    getTranslations("client.common"),
    listProvinces(),
    listRoutes(),
    getWebProfile().catch(() => ({})),
    listOffices().catch(() => []),
  ]);
  const routesIndexHref = localePath(locale, CLIENT_ROUTES.routesIndex);
  const hanoi = provinces.find((p) => p.slug === "ha-noi");
  const fromHanoi = routes.filter((r) => r.province_start_id === hanoi?.id);
  const places = new Set(
    routes.flatMap((r) => [r.province_start_id, r.province_end_id]),
  ).size;
  const address = webProfile.address?.replace(/\s+-\s+/g, ", ");

  const facts = [
    { key: "since", value: FOUNDING_YEAR },
    { key: "routes", value: routes.length },
    { key: "places", value: places },
  ];

  return (
    <main>
      <section className="about-hero ksb-hero">
        <div className="grid lg:grid-cols-2">
          <div className="relative h-60 sm:h-80 lg:order-2 lg:h-auto">
            <Image
              src="/assets/client/images/kingexpressbus/cabin/1.jpg"
              alt={t("hero.image_alt")}
              fill
              priority
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
          <div className="flex flex-col justify-center px-4 py-10 sm:px-6 lg:min-h-[32rem] lg:py-16 lg:pl-[max(2rem,calc((100vw-80rem)/2+2rem))] lg:pr-12">
            <h1 className="ksb-heading-xl">{t("hero.title")}</h1>
            <p className="mt-4 max-w-md text-xl leading-snug">{t("hero.subtitle")}</p>
            <div className="mt-7">
              <Link href={routesIndexHref} className="ksb-btn-primary">
                {t("hero.cta")}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {fromHanoi.length > 0 ? (
        <section className="pt-12 md:pt-16">
          <div className="ksb-container">
            <SectionHeader
              title={t("road.title")}
              action={
                <Link href={routesIndexHref} className="ksb-link">
                  {t("road.view_all", { count: routes.length })}
                </Link>
              }
            />
          </div>
          <RoadFromHanoi
            routes={fromHanoi}
            originName={hanoi.name}
            baseHref={routesIndexHref}
            locale={locale}
            labels={{ contact: tCommon("contact_price") }}
          />
        </section>
      ) : null}

      <section className="ksb-section">
        <div className="ksb-container grid gap-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-20">
          <p className="max-w-[34rem] text-2xl leading-snug md:text-[1.75rem]">
            {t("story")}
          </p>
          <dl className="ksb-facts self-end">
            {facts.map(({ key, value }) => (
              <div key={key}>
                <dt>{t(`facts.${key}`)}</dt>
                <dd className="ksb-time text-4xl leading-none">{value}</dd>
              </div>
            ))}
            <div>
              <dt>{t("facts.hotel_pickup")}</dt>
              <dd className="inline-flex items-center justify-end gap-2">
                {t("facts.hotel_pickup_value")}
                <InfoTip label={t("facts.hotel_pickup")}>
                  {t("facts.hotel_pickup_detail")}
                </InfoTip>
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="ksb-section pt-0 md:pt-0">
        <div className="ksb-container">
          <PhotoRow photos={PHOTOS} />
        </div>
      </section>

      <section className="ksb-section pt-0 md:pt-0">
        <div className="ksb-container">
          <SectionHeader title={t("fleet_title")} />
          <FleetPair />
        </div>
      </section>

      {address ? (
        <section className="grid border-t border-line lg:grid-cols-2">
          <div className="flex flex-col justify-center px-4 py-10 sm:px-6 lg:py-16 lg:pl-[max(2rem,calc((100vw-80rem)/2+2rem))] lg:pr-12">
            <h2 className="ksb-heading-md">{t("office.title")}</h2>
            <p className="mt-3 text-xl">{address}</p>
            <div className="mt-5 flex flex-col items-start gap-3">
              {getContactNumbers(webProfile).map((contact) => (
                <ContactNumberLink
                  key={contact.key}
                  contact={contact}
                  className="inline-flex min-h-[32px] items-center gap-2 hover:underline"
                />
              ))}
              <a
                href={mainOfficeUrl(offices, webProfile.address) ?? mapsSearchUrl(address)}
                target="_blank"
                rel="noopener noreferrer"
                className="ksb-link"
              >
                {t("office.directions")}
              </a>
            </div>
          </div>
          <iframe
            src={mapEmbedUrl({ query: address, zoom: 16, locale })}
            title={t("office.map_title")}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="block h-80 w-full border-0 bg-panel lg:h-[26rem]"
          />
        </section>
      ) : null}
    </main>
  );
}
