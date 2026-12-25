import { getTranslations, setRequestLocale } from "next-intl/server";
import { listHotels } from "@/services/hotel-api";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";
import { normalizeImageList } from "@/utils/client-format";
import { PLACE_PHOTOS } from "@/utils/place-covers";
import { buildPageMetadata } from "@/lib/seo";
import { PageHero } from "@/components/client/ui/page-hero";
import { PhotoRow } from "@/components/client/photos/photo-row";
import { SectionHeader } from "@/components/client/ui/section-header";
import { MediaCard } from "@/components/client/ui/media-card";
import { FeedbackEmpty } from "@/components/client/ui/feedback-state";

const HERO_IMAGE = "/assets/client/images/city_imgs/lao-cai-sa-pa.jpg";

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "client.hotels" });
  return buildPageMetadata({
    title: t("index.meta_title"),
    description: t("index.meta_description"),
    locale,
    path: CLIENT_ROUTES.hotels,
  });
}

export default async function HotelsIndexPage({ params }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("client.hotels");
  const hotels = await listHotels().catch(() => []);

  const [tNav, tPhotos] = await Promise.all([
    getTranslations("client.nav"),
    getTranslations("client.photos"),
  ]);
  return (
    <main>
      <PageHero
        title={t("index.title")}
        description={t("index.subtitle")}
        image={HERO_IMAGE}
        breadcrumbs={[
          { label: tNav("home"), href: localePath(locale, CLIENT_ROUTES.home) },
          { label: t("index.title") },
        ]}
      />
      <section className="ksb-container ksb-section">
        {hotels.length === 0 ? (
          <FeedbackEmpty title={t("index.empty")} />
        ) : (
          <div>
            {hotels.map((hotel, index) => (
              <MediaCard
                key={hotel.id}
                href={`${localePath(locale, CLIENT_ROUTES.hotels)}/${hotel.slug}`}
                image={hotel.thumbnail_url || normalizeImageList(hotel.image_list_url)[0]}
                title={hotel.name}
                priority={index === 0}
                meta={hotel.address}
                description={hotel.short_description}
                ctaLabel={t("index.view_details")}
              />
            ))}
          </div>
        )}
      </section>
      <section className="ksb-section border-t border-line">
        <div className="ksb-container">
          <SectionHeader title={tPhotos("around_sapa")} />
          <PhotoRow photos={PLACE_PHOTOS.sapa} />
        </div>
      </section>
    </main>
  );
}
