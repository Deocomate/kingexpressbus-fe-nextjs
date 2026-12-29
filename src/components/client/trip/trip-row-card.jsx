import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { InfoTip } from "@/components/client/ui/info-tip";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";
import {
  TripDetail,
  TripDetailTrigger,
  TripPhotosTrigger,
} from "@/components/client/trip/trip-detail-modal";
import {
  formatDurationMinutes,
  formatMoney,
  tripDurationMinutes,
} from "@/utils/client-format";

/** One departure as a timetable row: times, bus, price, book. */
export async function TripRowCard({ trip, locale, date }) {
  const t = await getTranslations({ locale, namespace: "client.route_show" });
  const hasSeats = trip.available_seats > 0 && !trip.is_blocked && !trip.is_booking_closed;
  const isOffDay = trip.is_blocked && trip.block_type === "off_day";
  const bookingHref = `${localePath(locale, CLIENT_ROUTES.booking)}?trip_id=${trip.trip_id}&date=${date}`;
  const services = Array.isArray(trip.bus_services) ? trip.bus_services : [];
  const duration = formatDurationMinutes(
    tripDurationMinutes(trip.start_time, trip.end_time),
    t,
  );

  return (
    <TripDetail trip={trip} date={date} locale={locale} hasSeats={hasSeats}>
      <article
        id={`trip-card-${trip.trip_id}`}
        className="ksb-trip-row grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 sm:gap-x-6 md:grid-cols-[8.5rem_minmax(0,1fr)_auto] xl:grid-cols-[8.5rem_13rem_minmax(0,1fr)_auto_auto]"
      >
        <TripPhotosTrigger trip={trip} className="hidden w-[7.75rem] md:row-span-2 md:block xl:row-span-1" />

        <div>
          <p className="ksb-time flex items-center gap-2.5 text-4xl leading-none max-[359px]:gap-1.5 max-[359px]:text-[1.75rem]">
            {String(trip.start_time).slice(0, 5)}
            <span className="h-0.5 w-4 shrink-0 bg-ink sm:w-6" aria-hidden="true" />
            {String(trip.end_time).slice(0, 5)}
          </p>
          <p className="mt-1.5 text-muted">{duration}</p>
        </div>

        <div className="order-3 flex min-w-0 items-center gap-4 md:order-none md:block md:col-start-2 xl:col-start-auto">
          <TripPhotosTrigger trip={trip} className="w-[4.5rem] max-[359px]:hidden md:hidden" />
          <div className="min-w-0">
            <h3 className="font-sans text-lg font-semibold leading-tight">
              {trip.bus_name}
              {services.length > 0 ? (
                <InfoTip label={t("filters.services_title")} className="ml-2">
                  {services.join(", ")}
                </InfoTip>
              ) : null}
            </h3>
            <TripDetailTrigger />
          </div>
        </div>

        <div className="text-right md:col-start-3 md:row-start-1 xl:col-start-auto xl:row-start-auto">
          <p className="ksb-price text-3xl leading-none max-[359px]:text-2xl">
            {formatMoney(trip.effective_price ?? trip.price, locale)}
          </p>
          {trip.has_surcharge ? (
            <p className="mt-1 text-sm">{t("trip_card.holiday_surcharge_badge")}</p>
          ) : null}
        </div>

        <div className="order-4 md:order-none">
          {hasSeats ? (
            <Link href={bookingHref} className="ksb-btn-primary w-full px-5">
              {t("trip_card.book_button")}
            </Link>
          ) : (
            <span className="inline-flex min-h-[48px] w-full items-center justify-center bg-panel px-4 text-center font-semibold text-muted max-[389px]:px-2">
              {isOffDay
                ? t("trip_card.off_day_button")
                : trip.is_departed
                  ? t("trip_card.departed_button")
                  : trip.is_booking_closed
                    ? t("trip_card.booking_closed_button")
                    : t("trip_card.sold_out_button")}
            </span>
          )}
        </div>
      </article>
    </TripDetail>
  );
}
