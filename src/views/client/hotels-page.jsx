import { MapPinned } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { listHotels } from "@/services/hotel-api";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";
import { normalizeImageList } from "@/utils/client-format";
import { buildPageMetadata } from "@/lib/seo";
import { PageHero } from "@/components/client/ui/page-hero";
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

  const tNav = await getTranslations("client.nav");
  return (
    <main>
      <PageHero
        eyebrow={t("index.eyebrow")}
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
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {hotels.map((hotel, index) => (
              <MediaCard
                key={hotel.id}
                href={`${localePath(locale, CLIENT_ROUTES.hotels)}/${hotel.slug}`}
                image={hotel.thumbnail_url || normalizeImageList(hotel.image_list_url)[0]}
                title={hotel.name}
                priority={index < 3}
                meta={
                  hotel.address ? (
                    <span className="inline-flex items-start gap-2">
                      <MapPinned className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                      <span>{hotel.address}</span>
                    </span>
                  ) : null
                }
                description={hotel.short_description}
                ctaLabel={t("index.view_details")}
              />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
