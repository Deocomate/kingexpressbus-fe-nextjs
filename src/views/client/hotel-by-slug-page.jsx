import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Filmstrip } from "@/components/client/ui/filmstrip";
import { InfoTip } from "@/components/client/ui/info-tip";
import { PageHero } from "@/components/client/ui/page-hero";
import { SectionHeader } from "@/components/client/ui/section-header";
import { ApiError } from "@/services/api-base";
import { getHotelBySlug } from "@/services/hotel-api";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";
import { formatMoney, normalizeImageList } from "@/utils/client-format";
import {
  JsonLd,
  buildBreadcrumbJsonLd,
  buildHotelJsonLd,
  buildPageMetadata,
} from "@/lib/seo";

const FALLBACK_IMAGE = "/assets/client/images/city_imgs/sapa.jpg";

function timeRange(from, to) {
  if (!from) return null;
  return to ? `${from} – ${to}` : from;
}

export async function generateMetadata({ params }) {
  const { locale, slug } = await params;
  const t = await getTranslations({ locale, namespace: "client.hotels" });
  let hotel;
  try {
    hotel = await getHotelBySlug(slug);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      return buildPageMetadata({
        title: t("index.meta_title"),
        locale,
        path: `${CLIENT_ROUTES.hotels}/${slug}`,
      });
    }
    throw err;
  }
  return buildPageMetadata({
    title: t("detail.meta_title", { name: hotel.name }),
    description:
      hotel.short_description ||
      t("detail.meta_description_fallback", { name: hotel.name }),
    locale,
    path: `${CLIENT_ROUTES.hotels}/${slug}`,
    images: hotel.thumbnail_url || undefined,
  });
}

export default async function HotelDetailPage({ params, searchParams }) {
  const { locale, slug } = await params;
  const query = await searchParams;
  setRequestLocale(locale);
  const [t, tNav] = await Promise.all([
    getTranslations("client.hotels"),
    getTranslations("client.nav"),
  ]);

  let hotel;
  try {
    hotel = await getHotelBySlug(slug, {
      check_in: query.check_in,
      check_out: query.check_out,
    });
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) notFound();
    throw err;
  }

  const gallery = normalizeImageList(hotel.image_list_url);
  const amenities = Array.isArray(hotel.amenities) ? hotel.amenities : [];
  const policies =
    hotel.policies && typeof hotel.policies === "object" ? hotel.policies : {};
  const policyRows = [
    { key: "check_in", value: timeRange(hotel.check_in_from, hotel.check_in_to) },
    { key: "check_out", value: timeRange(hotel.check_out_from, hotel.check_out_to) },
    { key: "payment_policy", value: policies.payment },
    { key: "cancel_policy", value: policies.cancellation },
  ].filter((row) => row.value);
  const bookingBase = localePath(locale, CLIENT_ROUTES.hotelBooking);

  return (
    <main>
      <JsonLd
        data={[
          buildHotelJsonLd(hotel, locale, `${CLIENT_ROUTES.hotels}/${slug}`),
          buildBreadcrumbJsonLd({
            name: hotel.name,
            locale,
            items: [
              { name: "Home", path: CLIENT_ROUTES.home },
              { name: "Hotels", path: CLIENT_ROUTES.hotels },
              { name: hotel.name, path: `${CLIENT_ROUTES.hotels}/${slug}` },
            ],
          }),
        ]}
      />
      <PageHero
        size="lg"
        title={hotel.name}
        description={hotel.short_description || hotel.address}
        image={hotel.thumbnail_url || gallery[0] || FALLBACK_IMAGE}
        imageAlt={hotel.name}
        breadcrumbs={[
          { label: tNav("home"), href: localePath(locale, CLIENT_ROUTES.home) },
          { label: t("index.title"), href: localePath(locale, CLIENT_ROUTES.hotels) },
          { label: hotel.name },
        ]}
      />

      <Filmstrip images={gallery.slice(0, 8)} />

      <section className="ksb-container ksb-section space-y-14">
        {hotel.description ? (
          <div
            className="ksb-prose"
            dangerouslySetInnerHTML={{ __html: hotel.description }}
          />
        ) : null}

        <div id="rooms" className="scroll-mt-28">
          <SectionHeader title={t("detail.rooms")} description={t("detail.rooms_hint")} />
          <div className="border-t-2 border-ink">
            {(hotel.rooms || []).map((room) => {
              const qs = new URLSearchParams({
                hotel: hotel.slug,
                room_id: String(room.id),
              });
              if (query.check_in) qs.set("check_in", query.check_in);
              if (query.check_out) qs.set("check_out", query.check_out);
              return (
                <article
                  key={room.id}
                  className="grid gap-5 border-b border-line py-6 md:grid-cols-[15rem_minmax(0,1fr)_auto] md:items-center md:gap-8"
                >
                  <div className="relative aspect-[3/2] w-full overflow-hidden bg-panel">
                    <Image
                      src={
                        room.thumbnail_url ||
                        normalizeImageList(room.image_list_url)[0] ||
                        hotel.thumbnail_url ||
                        FALLBACK_IMAGE
                      }
                      alt={room.name}
                      fill
                      sizes="(min-width: 768px) 15rem, 100vw"
                      className="object-cover"
                    />
                  </div>
                  <div>
                    <h3 className="ksb-heading-sm flex items-center gap-2">
                      {room.name}
                      {Array.isArray(room.amenities) && room.amenities.length ? (
                        <InfoTip label={t("detail.amenities")}>
                          {room.amenities.join(", ")}
                        </InfoTip>
                      ) : null}
                    </h3>
                    <p className="mt-1 text-muted">
                      {[room.bed_label, room.size_m2 ? `${room.size_m2} m²` : null]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    {typeof room.available_count === "number" ? (
                      <p className="mt-1">
                        {t("detail.available", { count: room.available_count })}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-end justify-between gap-4 md:flex-col md:items-end">
                    <div className="md:text-right">
                      {room.base_price > room.sale_price ? (
                        <p className="text-muted line-through">
                          {formatMoney(room.base_price, locale)}
                        </p>
                      ) : null}
                      <p>
                        <span className="ksb-price text-3xl">
                          {formatMoney(room.sale_price, locale)}
                        </span>{" "}
                        <span className="text-muted">{t("detail.per_night")}</span>
                      </p>
                    </div>
                    <Link
                      href={`${bookingBase}?${qs.toString()}`}
                      className="ksb-btn-primary"
                    >
                      {t("detail.book_room")}
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {amenities.length ? (
          <div>
            <SectionHeader title={t("detail.amenities")} />
            <ul className="gap-x-10 border-t border-line pt-4 sm:columns-2 lg:columns-3">
              {amenities.map((item) => (
                <li key={item} className="py-1.5">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {policyRows.length ? (
          <div>
            <SectionHeader title={t("detail.policies")} />
            <dl className="border-t border-line">
              {policyRows.map((row) => (
                <div
                  key={row.key}
                  className="grid gap-1 border-b border-line py-4 md:grid-cols-[14rem_minmax(0,1fr)]"
                >
                  <dt className="font-semibold">{t(`detail.${row.key}`)}</dt>
                  <dd className="max-w-prose">{row.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        ) : null}
      </section>
    </main>
  );
}
