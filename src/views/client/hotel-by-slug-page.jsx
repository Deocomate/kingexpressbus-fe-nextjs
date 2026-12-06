import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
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
  const t = await getTranslations("client.hotels");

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
      <section className="relative min-h-[52vh] overflow-hidden">
        <Image
          src={
            hotel.thumbnail_url ||
            gallery[0] ||
            "/assets/client/images/city_imgs/sapa.jpg"
          }
          alt={hotel.name}
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-linear-to-t from-contrast-900/90 via-contrast-900/40 to-contrast-900/10" />
        <div className="ksb-container relative flex min-h-[52vh] flex-col justify-end pb-10 pt-24 text-white">
          <p className="ksb-eyebrow text-brand-400">{t("detail.eyebrow")}</p>
          <h1 className="ksb-heading-xl mt-3 max-w-4xl">
            {hotel.name}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-white/80 md:text-lg">
            {hotel.short_description || hotel.address}
          </p>
        </div>
      </section>

      <section className="ksb-container ksb-section space-y-12">
        {gallery.length > 1 ? (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:grid-rows-2">
            {gallery.slice(0, 7).map((src, index) => (
              <div
                key={src}
                className={`relative w-full overflow-hidden rounded-panel bg-panel ${index === 0 ? "col-span-2 h-56 md:row-span-2 md:h-full" : "h-36 md:h-44"}`}
              >
                <Image
                  src={src}
                  alt=""
                  fill
                  sizes="(min-width: 768px) 25vw, 50vw"
                  className="object-cover"
                />
              </div>
            ))}
          </div>
        ) : null}

        {hotel.description ? (
          <div
            className="ksb-prose max-w-none"
            dangerouslySetInnerHTML={{ __html: hotel.description }}
          />
        ) : null}

        {amenities.length ? (
          <div>
            <h2 className="ksb-heading-md text-ink">
              {t("detail.amenities")}
            </h2>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {amenities.map((item) => (
                <li key={item} className="flex items-center gap-2.5 rounded-control border border-line bg-surface px-4 py-3 text-sm font-medium text-ink">
                  <Check className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <h2 className="ksb-heading-md text-ink">
              {t("detail.rooms")}
            </h2>
            <p className="text-sm text-muted">{t("detail.rooms_hint")}</p>
          </div>
          <div className="space-y-4">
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
                  className="ksb-panel grid gap-5 p-4 transition hover:shadow-card md:grid-cols-[220px_1fr_auto] md:p-5"
                >
                  <div className="relative h-44 w-full min-h-[160px] overflow-hidden rounded-xl bg-panel md:h-full">
                    <Image
                      src={
                        room.thumbnail_url ||
                        normalizeImageList(room.image_list_url)[0] ||
                        hotel.thumbnail_url ||
                        "/assets/client/images/city_imgs/sapa.jpg"
                      }
                      alt={room.name}
                      fill
                      sizes="(min-width: 768px) 180px, 100vw"
                      className="object-cover"
                    />
                  </div>
                  <div>
                    <h3 className="font-display text-xl font-extrabold text-ink">{room.name}</h3>
                    <p className="mt-1 text-sm text-muted">
                      {[room.bed_label, room.size_m2 ? `${room.size_m2} m²` : null]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    {Array.isArray(room.amenities) ? (
                      <p className="mt-3 line-clamp-2 text-sm text-muted">
                        {room.amenities.join(" · ")}
                      </p>
                    ) : null}
                    {typeof room.available_count === "number" ? (
                      <p className="mt-3 inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                        {t("detail.available", { count: room.available_count })}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex flex-col items-start justify-center gap-2 border-t border-line pt-4 md:items-end md:border-l md:border-t-0 md:pl-6 md:pt-0">
                    {room.base_price > room.sale_price ? (
                      <p className="text-sm text-muted line-through">
                        {formatMoney(room.base_price, locale)}
                      </p>
                    ) : null}
                    <p className="ksb-price text-2xl font-extrabold">
                      {formatMoney(room.sale_price, locale)}
                    </p>
                    <p className="text-xs text-muted">{t("detail.per_night")}</p>
                    <Link
                      href={`${bookingBase}?${qs.toString()}`}
                      className="ksb-btn-primary mt-2 px-6 text-sm"
                    >
                      {t("detail.book_room")}
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {(policies.payment || policies.cancellation || hotel.check_in_from) && (
          <div className="ksb-panel p-6 md:p-8">
            <h2 className="ksb-heading-md text-ink">
              {t("detail.policies")}
            </h2>
            <dl className="mt-6 grid gap-5 text-sm md:grid-cols-2">
              {hotel.check_in_from ? (
                <div>
                  <dt className="font-bold text-ink">{t("detail.check_in")}</dt>
                  <dd className="mt-1 text-muted">
                    {hotel.check_in_from}
                    {hotel.check_in_to ? ` – ${hotel.check_in_to}` : ""}
                  </dd>
                </div>
              ) : null}
              {hotel.check_out_from ? (
                <div>
                  <dt className="font-bold text-ink">{t("detail.check_out")}</dt>
                  <dd className="mt-1 text-muted">
                    {hotel.check_out_from}
                    {hotel.check_out_to ? ` – ${hotel.check_out_to}` : ""}
                  </dd>
                </div>
              ) : null}
              {policies.payment ? (
                <div>
                  <dt className="font-bold text-ink">{t("detail.payment_policy")}</dt>
                  <dd className="mt-1 text-muted">{policies.payment}</dd>
                </div>
              ) : null}
              {policies.cancellation ? (
                <div>
                  <dt className="font-bold text-ink">{t("detail.cancel_policy")}</dt>
                  <dd className="mt-1 text-muted">{policies.cancellation}</dd>
                </div>
              ) : null}
            </dl>
          </div>
        )}
      </section>
    </main>
  );
}
