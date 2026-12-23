import Link from "next/link";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ApiError } from "@/services/api-base";
import { getSignedHotelBooking } from "@/services/hotel-api";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";
import { formatIsoDate, formatMoney } from "@/utils/client-format";
import { PageHero } from "@/components/client/ui/page-hero";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({
    locale,
    namespace: "client.hotels.success",
  });
  return buildPageMetadata({
    title: t("meta_title"),
    description: t("meta_description"),
    locale,
    path: CLIENT_ROUTES.hotelBooking,
    noIndex: true,
  });
}

export default async function HotelBookingSuccessPage({ params, searchParams }) {
  const { locale, bookingId } = await params;
  const { expires, signature } = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("client.hotels.success");

  let booking = null;
  if (expires && signature) {
    try {
      booking = await getSignedHotelBooking(Number(bookingId), expires, signature);
    } catch (err) {
      if (!(err instanceof ApiError)) throw err;
    }
  }

  return (
    <main>
      <PageHero title={t("title")} description={t("subtitle")} />
      <section className="ksb-container ksb-section">
        {booking ? (
          <dl className="ksb-facts max-w-2xl">
            <div>
              <dt>{t("code")}</dt>
              <dd>#{booking.booking_code}</dd>
            </div>
            <div>
              <dt>{t("hotel")}</dt>
              <dd>{booking.hotel_name_snapshot}</dd>
            </div>
            <div>
              <dt>{t("room")}</dt>
              <dd>{booking.room_name_snapshot}</dd>
            </div>
            <div>
              <dt>{t("dates")}</dt>
              <dd>
                {formatIsoDate(booking.check_in)} - {formatIsoDate(booking.check_out)}
              </dd>
            </div>
            <div>
              <dt>{t("total")}</dt>
              <dd className="ksb-price text-3xl leading-none">
                {formatMoney(booking.total_price, locale)}
              </dd>
            </div>
          </dl>
        ) : (
          <p className="text-muted">{t("missing")}</p>
        )}
        <Link
          href={localePath(locale, CLIENT_ROUTES.hotels)}
          className="ksb-btn-primary mt-8"
        >
          {t("back")}
        </Link>
      </section>
    </main>
  );
}
