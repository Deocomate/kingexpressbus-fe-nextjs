import { getTranslations, setRequestLocale } from "next-intl/server";
import { ApiError } from "@/services/api-base";
import { getRouteBySlug, getTripDetail } from "@/services/booking-api";
import { getWebProfile } from "@/services/client-api";
import { BookingForm } from "@/components/client/booking/booking-form";
import { InfoTip } from "@/components/client/ui/info-tip";
import { buildPageMetadata } from "@/lib/seo";
import { CLIENT_ROUTES } from "@/services/client-routes";
import { hasCabinVariants } from "@/utils/client-format";
import { pickContactFields } from "@/utils/contact-numbers";

function formatDate(iso) {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

/** Trip stops with the province the route endpoint knows; the map needs it. */
async function withProvinces(trip) {
  const route = await getRouteBySlug(trip.route_slug).catch(() => null);
  const provinces = new Map(
    route?.stops?.map((stop) => [stop.stop_id, stop.province_name]),
  );
  return {
    ...trip,
    stops: trip.stops?.map((stop) => ({
      ...stop,
      province_name: provinces.get(stop.stop_id),
    })),
  };
}

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({
    locale,
    namespace: "client.booking.create",
  });
  return buildPageMetadata({
    title: t("meta_title"),
    description: t("meta_description"),
    locale,
    path: CLIENT_ROUTES.booking,
    noIndex: true,
  });
}

export default async function BookingCreatePage({ params, searchParams }) {
  const { locale } = await params;
  const { trip_id: tripIdParam, date } = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("client.booking.create");
  const tripId = tripIdParam ? Number(tripIdParam) : NaN;

  if (!Number.isFinite(tripId) || !date) {
    return (
      <main className="ksb-container ksb-section">
        <p className="ksb-heading-sm">{t("trip_not_found")}</p>
      </main>
    );
  }

  let trip;
  try {
    trip = await getTripDetail(tripId, date);
  } catch (err) {
    return (
      <main className="ksb-container ksb-section">
        <p className="ksb-heading-sm">
          {err instanceof ApiError && err.status === 404
            ? t("trip_not_found")
            : t("invalid_date")}
        </p>
      </main>
    );
  }

  const [webProfile, tripWithProvinces] = await Promise.all([
    getWebProfile(),
    withProvinces(trip),
  ]);

  return (
    <main className="bg-page text-ink ksb-page-has-action-bar">
      <section className="ksb-hero">
        <div className="ksb-container flex flex-wrap items-end justify-between gap-x-12 gap-y-4 py-5 lg:py-8">
          <div>
            <h1 className="ksb-heading-lg">{trip.route_name}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-4 text-lg">
              <span className="font-semibold">{formatDate(date)}</span>
              <span className="inline-flex items-center gap-2">
                {trip.bus_name}
                {trip.bus_services?.length > 0 ? (
                  <InfoTip label={t("amenities_title")}>
                    {trip.bus_services.join(", ")}. {t("insurance_badge")}.
                  </InfoTip>
                ) : null}
              </span>
            </p>
            {hasCabinVariants(trip) ? <p className="mt-1">{t("cabin_note")}</p> : null}
          </div>
          <p className="ksb-time flex w-full items-center gap-4 text-4xl leading-none sm:w-auto lg:text-6xl">
            {trip.start_time.slice(0, 5)}
            <span className="h-1 flex-1 bg-ink sm:w-24 sm:flex-none lg:w-40" aria-hidden="true" />
            {trip.end_time.slice(0, 5)}
          </p>
        </div>
      </section>
      <BookingForm
        trip={tripWithProvinces}
        date={date}
        locale={locale}
        webProfile={{
          ...pickContactFields(webProfile),
          zalo_url: webProfile.zalo_url,
          online_payment_enabled: webProfile.online_payment_enabled !== false,
        }}
      />
    </main>
  );
}
