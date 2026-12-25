import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Filmstrip } from "@/components/client/ui/filmstrip";
import { PhotoRow } from "@/components/client/photos/photo-row";
import { PageHero } from "@/components/client/ui/page-hero";
import { ApiError } from "@/services/api-base";
import { getTourBySlug } from "@/services/tour-api";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";
import { formatMoney, normalizeImageList } from "@/utils/client-format";
import { tourPhotos } from "@/utils/place-covers";
import {
  JsonLd,
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  buildTourJsonLd,
} from "@/lib/seo";

const FALLBACK_IMAGE = "/assets/client/images/city_imgs/sapa.jpg";

export async function generateMetadata({ params }) {
  const { locale, slug } = await params;
  const t = await getTranslations({ locale, namespace: "client.tours" });
  let tour;
  try {
    tour = await getTourBySlug(slug);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      return { title: t("index.meta_title") };
    }
    throw err;
  }
  return buildPageMetadata({
    title: t("detail.meta_title", { name: tour.name }),
    description:
      tour.short_description ||
      t("detail.meta_description_fallback", { name: tour.name }),
    locale,
    path: `${CLIENT_ROUTES.tours}/${slug}`,
    images: tour.thumbnail_url || undefined,
  });
}

export default async function TourDetailPage({ params }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const [t, tNav] = await Promise.all([
    getTranslations("client.tours"),
    getTranslations("client.nav"),
  ]);

  let tour;
  try {
    tour = await getTourBySlug(slug);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) notFound();
    throw err;
  }

  const gallery = normalizeImageList(tour.image_list_url);
  const lists = ["highlights", "includes", "excludes"]
    .map((key) => ({ key, items: Array.isArray(tour[key]) ? tour[key] : [] }))
    .filter(({ items }) => items.length);

  return (
    <main>
      <JsonLd
        data={[
          buildTourJsonLd(tour, locale, `${CLIENT_ROUTES.tours}/${slug}`),
          buildBreadcrumbJsonLd({
            name: tour.name,
            locale,
            items: [
              { name: "Home", path: CLIENT_ROUTES.home },
              { name: "Tours", path: CLIENT_ROUTES.tours },
              { name: tour.name, path: `${CLIENT_ROUTES.tours}/${slug}` },
            ],
          }),
        ]}
      />
      <PageHero
        size="lg"
        title={tour.name}
        description={tour.short_description}
        image={tour.thumbnail_url || gallery[0] || FALLBACK_IMAGE}
        imageAlt={tour.name}
        breadcrumbs={[
          { label: tNav("home"), href: localePath(locale, CLIENT_ROUTES.home) },
          { label: t("index.title"), href: localePath(locale, CLIENT_ROUTES.tours) },
          { label: tour.name },
        ]}
      />

      <div className="border-b-2 border-ink">
        <div className="ksb-container flex flex-wrap items-center justify-between gap-x-8 gap-y-4 py-5">
          <p>
            <span className="ksb-price text-4xl leading-none">
              {formatMoney(tour.base_price, locale)}
            </span>
            <span className="ml-4 text-muted">
              {tour.duration_label || t("index.duration_tba")}
            </span>
          </p>
          <Link
            href={`${localePath(locale, CLIENT_ROUTES.tourBooking)}?tour=${tour.slug}`}
            className="ksb-btn-primary w-full sm:w-auto"
          >
            {t("detail.book")}
          </Link>
        </div>
      </div>

      {gallery.length > 1 ? (
        <Filmstrip images={gallery.slice(0, 8)} />
      ) : (
        <div className="ksb-container pt-8 md:pt-12">
          <PhotoRow photos={tourPhotos(tour.slug).slice(1)} />
        </div>
      )}

      <section className="ksb-container ksb-section grid gap-12 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-20">
        <div className="min-w-0 space-y-10">
          {tour.description ? (
            <div
              className="ksb-prose"
              dangerouslySetInnerHTML={{ __html: tour.description }}
            />
          ) : null}
          {tour.itinerary ? (
            <div>
              <h2 className="ksb-heading-md mb-4">{t("detail.itinerary")}</h2>
              <div
                className="ksb-prose"
                dangerouslySetInnerHTML={{ __html: tour.itinerary }}
              />
            </div>
          ) : null}
        </div>
        <div className="space-y-10">
          {lists.map(({ key, items }) => (
            <div key={key}>
              <h2 className="ksb-heading-sm mb-2">{t(`detail.${key}`)}</h2>
              <ul className="divide-y divide-line border-y border-line">
                {items.map((item) => (
                  <li key={item} className="py-2.5">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
