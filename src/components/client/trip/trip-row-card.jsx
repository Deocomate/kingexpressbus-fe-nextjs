import Image from "next/image";
import Link from "next/link";
import { Ticket, Zap } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";
import { TripDetailModal } from "@/components/client/trip/trip-detail-modal";
import {
  formatDurationMinutes,
  formatMoney,
  primaryBusImage,
  tripDurationMinutes,
} from "@/utils/client-format";

function tripStatus(trip, t) {
  const hasSeats = trip.available_seats > 0 && !trip.is_blocked;
  const isOffDay = trip.is_blocked && trip.block_type === "off_day";
  if (isOffDay) {
    return {
      hasSeats,
      isOffDay,
      canBook: false,
      badge: t("trip_card.off_day_badge"),
      bookLabel: t("trip_card.off_day_button"),
      badgeClass: "bg-rose-500 text-white",
    };
  }
  if (!hasSeats) {
    return {
      hasSeats,
      isOffDay,
      canBook: false,
      badge: t("trip_card.seats_full"),
      bookLabel: t("trip_card.sold_out_button"),
      badgeClass: "bg-white/95 text-muted",
    };
  }
  return {
    hasSeats,
    isOffDay,
    canBook: true,
    badge: t("trip_card.seats_left", { count: trip.available_seats }),
    bookLabel: t("trip_card.book_button"),
    badgeClass: "bg-emerald-500 text-white",
  };
}

export async function TripRowCard({ trip, locale, date }) {
  const t = await getTranslations({
    locale,
    namespace: "client.route_show",
  });
  const status = tripStatus(trip, t);
  const durationLabel = formatDurationMinutes(
    tripDurationMinutes(trip.start_time, trip.end_time),
    t,
  );
  const tripPrice = trip.effective_price ?? trip.price;
  const bookingHref = `${localePath(locale, CLIENT_ROUTES.booking)}?trip_id=${trip.trip_id}&date=${date}`;
  const services = Array.isArray(trip.bus_services) ? trip.bus_services : [];
  const thumbnailSrc = primaryBusImage(trip);

  return (
    <article className="ksb-trip-row group" id={`trip-card-${trip.trip_id}`}>
      <div className="grid md:grid-cols-[176px_minmax(0,1fr)] lg:grid-cols-[176px_minmax(0,1fr)_220px]">
        <div className="relative aspect-16/9 overflow-hidden bg-panel md:m-4 md:aspect-auto md:h-[calc(100%-2rem)] md:min-h-36 md:rounded-xl">
          <Image
            src={thumbnailSrc}
            alt={trip.bus_name}
            fill
            sizes="(min-width: 768px) 176px, 100vw"
            className="object-cover transition duration-500 group-hover:scale-[1.04]"
          />
          <span
            className={`absolute left-2.5 top-2.5 inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold shadow-xs ${status.badgeClass}`}
          >
            {status.badge}
          </span>
        </div>

        <div className="flex min-w-0 flex-col gap-4 p-4 md:py-5 md:pl-1 md:pr-5 lg:pr-6">
          <div className="min-w-0">
            <h3 className="truncate font-display text-lg font-extrabold leading-tight text-ink">
              {trip.bus_name}
            </h3>
            <p className="mt-1 text-sm text-muted">
              {trip.bus_model ?? t("trip_card.not_updated")}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <p className="font-numeric text-2xl font-extrabold tabular-nums text-ink">
              {String(trip.start_time).slice(0, 5)}
            </p>
            <div className="flex flex-1 flex-col items-center gap-1">
              <span className="whitespace-nowrap text-xs font-semibold text-muted">
                {durationLabel}
              </span>
              <div className="flex w-full items-center gap-1.5">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full border-2 border-pickup bg-white" />
                <span className="h-px flex-1 border-t-2 border-dashed border-line-strong" />
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-dropoff" />
              </div>
            </div>
            <p className="font-numeric text-2xl font-extrabold tabular-nums text-ink">
              {String(trip.end_time).slice(0, 5)}
            </p>
          </div>

          {services.length > 0 ? (
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              {services.slice(0, 4).map((service) => (
                <span key={service} className="ksb-badge py-0.5 text-[11px]">
                  {service}
                </span>
              ))}
              {services.length > 4 ? (
                <span className="ksb-badge py-0.5 text-[11px]">
                  +{services.length - 4}
                </span>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="flex flex-col justify-between gap-4 border-t border-line p-4 md:col-span-2 md:flex-row md:items-center lg:col-span-1 lg:flex-col lg:items-stretch lg:border-l lg:border-t-0 lg:p-5">
          <div className="flex items-end justify-between gap-3 lg:flex-col lg:items-end">
            <div className="lg:text-right">
              <p className="ksb-price text-2xl font-extrabold leading-none">
                {formatMoney(tripPrice, locale)}
              </p>
              {trip.has_surcharge ? (
                <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                  <Zap className="h-3 w-3" aria-hidden="true" />
                  {t("trip_card.holiday_surcharge_badge")}
                </span>
              ) : null}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 md:flex md:w-auto lg:grid lg:grid-cols-1">
            {status.canBook ? (
              <Link
                href={bookingHref}
                className="ksb-btn-primary order-2 px-4 text-sm lg:order-1"
              >
                <Ticket className="h-4 w-4" aria-hidden="true" />
                {status.bookLabel}
              </Link>
            ) : (
              <span className="ksb-btn-primary pointer-events-none order-2 px-4 text-sm opacity-50 shadow-none lg:order-1">
                <Ticket className="h-4 w-4" aria-hidden="true" />
                {status.bookLabel}
              </span>
            )}
            <div className="order-1 lg:order-2 [&>button]:w-full">
              <TripDetailModal
                trip={trip}
                date={date}
                locale={locale}
                hasSeats={status.hasSeats}
              />
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
