import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ApiError } from "@/services/api-base";
import { getTourBySlug } from "@/services/tour-api";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";
import { formatMoney, normalizeImageList } from "@/utils/client-format";
import {
  JsonLd,
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  buildTourJsonLd,
} from "@/lib/seo";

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
  const t = await getTranslations("client.tours");

  let tour;
  try {
    tour = await getTourBySlug(slug);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) notFound();
    throw err;
  }

  const gallery = normalizeImageList(tour.image_list_url);
  const highlights = Array.isArray(tour.highlights) ? tour.highlights : [];
  const includes = Array.isArray(tour.includes) ? tour.includes : [];
  const excludes = Array.isArray(tour.excludes) ? tour.excludes : [];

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
      <section className="relative min-h-[48vh] overflow-hidden">
        <Image
          src={
            tour.thumbnail_url ||
            gallery[0] ||
            "/assets/client/images/city_imgs/sapa.jpg"
          }
          alt={tour.name}
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-linear-to-t from-contrast-900/90 via-contrast-900/40 to-contrast-900/10" />
        <div className="ksb-container relative flex min-h-[48vh] flex-col justify-end pb-10 pt-24 text-white">
          <p className="ksb-eyebrow text-brand-400">{t("detail.eyebrow")}</p>
          <h1 className="ksb-heading-xl mt-3 max-w-4xl">
            {tour.name}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-white/80 md:text-lg">
            {tour.short_description}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-4 rounded-panel border border-white/15 bg-white/10 p-3 pl-5 backdrop-blur sm:inline-flex">
            <span className="font-numeric text-2xl font-extrabold text-brand-400">
              {formatMoney(tour.base_price, locale)}
            </span>
            <span className="text-sm text-white/80">
              {tour.duration_label || t("index.duration_tba")}
            </span>
            <Link
              href={`${localePath(locale, CLIENT_ROUTES.tourBooking)}?tour=${tour.slug}`}
              className="ksb-btn-primary px-5 text-sm"
            >
              {t("detail.book")}
            </Link>
          </div>
        </div>
      </section>

      <section className="ksb-container ksb-section max-w-5xl space-y-10">
        {tour.description ? (
          <div
            className="ksb-prose max-w-none"
            dangerouslySetInnerHTML={{ __html: tour.description }}
          />
        ) : null}
        {tour.itinerary ? (
          <div>
            <h2 className="ksb-heading-md text-ink">
              {t("detail.itinerary")}
            </h2>
            <div
              className="ksb-prose mt-3 max-w-none"
              dangerouslySetInnerHTML={{ __html: tour.itinerary }}
            />
          </div>
        ) : null}
        {highlights.length ? (
          <div>
            <h2 className="ksb-heading-md text-ink">
              {t("detail.highlights")}
            </h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-6 text-muted marker:text-brand-600">
              {highlights.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        ) : null}
        <div className="grid gap-6 md:grid-cols-2">
          {includes.length ? (
            <div className="ksb-panel p-6">
              <h3 className="font-display text-lg font-extrabold text-ink">
                {t("detail.includes")}
              </h3>
              <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-6 text-muted marker:text-brand-600">
                {includes.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ) : null}
          {excludes.length ? (
            <div className="ksb-panel p-6">
              <h3 className="font-display text-lg font-extrabold text-ink">
                {t("detail.excludes")}
              </h3>
              <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-6 text-muted marker:text-brand-600">
                {excludes.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </section>
    </main>
  );
}
