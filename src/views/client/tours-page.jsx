import { Clock3 } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { listTours } from "@/services/tour-api";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";
import { formatMoney } from "@/utils/client-format";
import { buildPageMetadata } from "@/lib/seo";
import { PageHero } from "@/components/client/ui/page-hero";
import { MediaCard } from "@/components/client/ui/media-card";
import { FeedbackEmpty } from "@/components/client/ui/feedback-state";

const HERO_IMAGE = "/assets/client/images/city_imgs/sapa.jpg";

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
        {tours.length === 0 ? (
          <FeedbackEmpty title={t("index.empty")} />
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {tours.map((tour, index) => (
              <MediaCard
                key={tour.id}
                href={`${localePath(locale, CLIENT_ROUTES.tours)}/${tour.slug}`}
                image={tour.thumbnail_url}
                title={tour.name}
                priority={index < 3}
                description={tour.short_description}
                meta={
                  <span className="inline-flex items-center gap-1.5">
                    <Clock3 className="h-4 w-4 text-brand-600" aria-hidden="true" />
                    {tour.duration_label || t("index.duration_tba")}
                  </span>
                }
                footer={
                  <span className="ksb-price text-xl font-extrabold">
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
