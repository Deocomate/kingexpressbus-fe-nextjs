import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { InfoTip } from "@/components/client/ui/info-tip";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";
import { TripDetailModal } from "@/components/client/trip/trip-detail-modal";
import {
  formatDurationMinutes,
  formatMoney,
  primaryBusImage,
  tripDurationMinutes,
} from "@/utils/client-format";

/** One departure as a timetable row: times, bus, price, book. */
export async function TripRowCard({ trip, locale, date }) {
  const t = await getTranslations({ locale, namespace: "client.route_show" });
  const hasSeats = trip.available_seats > 0 && !trip.is_blocked;
  const isOffDay = trip.is_blocked && trip.block_type === "off_day";
  const bookingHref = `${localePath(locale, CLIENT_ROUTES.booking)}?trip_id=${trip.trip_id}&date=${date}`;
  const services = Array.isArray(trip.bus_services) ? trip.bus_services : [];
  const duration = formatDurationMinutes(
    tripDurationMinutes(trip.start_time, trip.end_time),
    t,
  );

  return (
    <article
      id={`trip-card-${trip.trip_id}`}
      className="ksb-trip-row grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-4 md:grid-cols-[9rem_minmax(0,1fr)_auto] lg:grid-cols-[9rem_15rem_minmax(0,1fr)_auto_11rem] lg:gap-x-10"
    >
      <div className="relative hidden aspect-[3/2] overflow-hidden bg-panel md:row-span-2 md:block lg:row-span-1">
        <Image
          src={primaryBusImage(trip)}
          alt=""
          fill
          sizes="9rem"
          className="object-cover"
        />
      </div>

      <div>
        <p className="ksb-time flex items-center gap-3 text-4xl leading-none">
          {String(trip.start_time).slice(0, 5)}
          <span className="h-0.5 w-6 bg-ink sm:w-10" aria-hidden="true" />
          {String(trip.end_time).slice(0, 5)}
        </p>
        <p className="mt-1.5 text-muted">{duration}</p>
      </div>

      <div className="order-3 col-span-2 min-w-0 md:order-none md:col-span-1 md:col-start-2 lg:col-start-auto">
        <h3 className="flex items-center gap-2 font-sans text-lg font-semibold">
          {trip.bus_name}
          {services.length > 0 ? (
            <InfoTip label={t("filters.services_title")}>{services.join(", ")}</InfoTip>
          ) : null}
        </h3>
        <TripDetailModal trip={trip} date={date} locale={locale} hasSeats={hasSeats} />
      </div>

      <div className="text-right md:col-start-3 md:row-start-1 lg:col-start-auto lg:row-start-auto">
        <p className="ksb-price text-3xl leading-none">
          {formatMoney(trip.effective_price ?? trip.price, locale)}
        </p>
        {trip.has_surcharge ? (
          <p className="mt-1 text-sm">{t("trip_card.holiday_surcharge_badge")}</p>
        ) : null}
      </div>

      <div className="order-4 col-span-2 md:order-none md:col-span-1">
        {hasSeats ? (
          <Link href={bookingHref} className="ksb-btn-primary w-full">
            {t("trip_card.book_button")}
          </Link>
        ) : (
          <span className="inline-flex min-h-[48px] w-full items-center justify-center bg-panel font-semibold text-muted">
            {isOffDay ? t("trip_card.off_day_button") : t("trip_card.sold_out_button")}
          </span>
        )}
      </div>
    </article>
  );
}
