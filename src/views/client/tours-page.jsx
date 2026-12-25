import { getTranslations, setRequestLocale } from "next-intl/server";
import { listTours } from "@/services/tour-api";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";
import { formatMoney } from "@/utils/client-format";
import { photoSrc } from "@/utils/place-covers";
import { buildPageMetadata } from "@/lib/seo";
import { PageHero } from "@/components/client/ui/page-hero";
import { MediaCard } from "@/components/client/ui/media-card";
import { FeedbackEmpty } from "@/components/client/ui/feedback-state";

const HERO_IMAGE = photoSrc("sapa-muong-hoa");

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "client.tours" });
  return buildPageMetadata({
    title: t("index.meta_title"),
    description: t("index.meta_description"),
    locale,
    path: CLIENT_ROUTES.tours,
  });
}

export default async function ToursIndexPage({ params }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("client.tours");
  const tours = await listTours().catch(() => []);

  const tNav = await getTranslations("client.nav");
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
        {tours.length === 0 ? (
          <FeedbackEmpty title={t("index.empty")} />
        ) : (
          <div>
            {tours.map((tour, index) => (
              <MediaCard
                key={tour.id}
                href={`${localePath(locale, CLIENT_ROUTES.tours)}/${tour.slug}`}
                image={tour.thumbnail_url}
                title={tour.name}
                priority={index === 0}
                description={tour.short_description}
                meta={tour.duration_label || t("index.duration_tba")}
                footer={
                  <span className="ksb-price text-3xl">
                    {formatMoney(tour.base_price, locale)}
                  </span>
                }
              />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
