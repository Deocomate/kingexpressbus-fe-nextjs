import Link from "next/link";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ApiError } from "@/services/api-base";
import { getSignedTourBooking } from "@/services/tour-api";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";
import { formatIsoDate, formatMoney } from "@/utils/client-format";
import { PageHero } from "@/components/client/ui/page-hero";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({
    locale,
    namespace: "client.tours.success",
  });
  return buildPageMetadata({
    title: t("meta_title"),
    description: t("meta_description"),
    locale,
    path: CLIENT_ROUTES.tourBooking,
    noIndex: true,
  });
}

export default async function TourBookingSuccessPage({ params, searchParams }) {
  const { locale, bookingId } = await params;
  const { expires, signature } = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("client.tours.success");

  let booking = null;
  if (expires && signature) {
    try {
      booking = await getSignedTourBooking(Number(bookingId), expires, signature);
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
              <dt>{t("tour")}</dt>
              <dd>{booking.tour_name_snapshot}</dd>
            </div>
            <div>
              <dt>{t("date")}</dt>
              <dd>{formatIsoDate(booking.tour_date)}</dd>
            </div>
            <div>
              <dt>{t("guests")}</dt>
              <dd>{booking.guests}</dd>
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
          href={localePath(locale, CLIENT_ROUTES.tours)}
          className="ksb-btn-primary mt-8"
        >
          {t("back")}
        </Link>
      </section>
    </main>
  );
}
