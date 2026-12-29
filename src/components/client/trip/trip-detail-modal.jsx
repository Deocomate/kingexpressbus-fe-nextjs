"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { PhotoPile, PhotoStack } from "@/components/client/ui/photo-stack";
import { getTripDetail } from "@/services/booking-api";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";
import {
  formatDurationMinutes,
  formatIsoDate,
  formatMoney,
  hasCabinVariants,
  normalizeImageList,
  primaryBusImage,
  tripDurationMinutes,
} from "@/utils/client-format";
import { cn } from "@/utils/cn";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const MAX_PHOTOS = 6;

export function tripPhotos(trip) {
  const list = normalizeImageList(trip.bus_images);
  return (list.length ? list : [primaryBusImage(trip)]).slice(0, MAX_PHOTOS);
}

function isPickup(stop) {
  return stop.stop_type === "pickup" || stop.stop_type === "both";
}

function isDropoff(stop) {
  return stop.stop_type === "dropoff" || stop.stop_type === "both";
}

function StopList({ title, stops, dropoff = false, emptyLabel }) {
  return (
    <div>
      <h3 className="mb-2 font-sans text-base font-semibold">{title}</h3>
      {stops.length === 0 ? (
        <p className="text-muted">{emptyLabel}</p>
      ) : (
        <ul className="space-y-2">
          {stops.map((stop) => (
            <li key={stop.stop_id} className="flex gap-3">
              <span
                className={cn(
                  "mt-1.5 h-3 w-3 shrink-0 rounded-full border-2",
                  dropoff ? "border-dropoff bg-dropoff" : "border-ink",
                )}
                aria-hidden="true"
              />
              {stop.name || stop.stop_name}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * Trip detail viewer: the bus photos as a pile to swipe through, next to the
 * facts and the booking button. Full screen on phones, side by side from lg.
 *
 * `children` is the trip row; the triggers below open the viewer from inside it.
 * Photos come with the row, so only the stops are loaded on opening.
 */
export function TripDetail({ trip, date, locale, hasSeats, children }) {
  const t = useTranslations("client.route_show");
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [stops, setStops] = useState(null);
  const [error, setError] = useState(false);
  const opener = useRef(null);

  useEffect(() => {
    if (!open || stops) return undefined;
    let cancelled = false;
    setError(false);
    getTripDetail(trip.trip_id, date)
      .then((detail) => {
        if (!cancelled) setStops(detail.stops ?? []);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [open, stops, trip.trip_id, date]);

  function onOpenChange(next) {
    if (next) opener.current = document.activeElement;
    setOpen(next);
    setExpanded(false);
  }

  const services = Array.isArray(trip.bus_services) ? trip.bus_services : [];
  const bookingHref = `${localePath(locale, CLIENT_ROUTES.booking)}?trip_id=${trip.trip_id}&date=${date}`;
  const photoLabels = {
    photo: (current, total) => t("details_modal.photo_position", { current, total }),
    previous: t("details_modal.lightbox_prev_aria"),
    next: t("details_modal.lightbox_next_aria"),
    expand: t("details_modal.expand"),
    collapse: t("details_modal.collapse"),
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {children}
      <DialogContent
        size="xl"
        overlayClassName="bg-contrast-900/85 backdrop-blur-none"
        onCloseAutoFocus={(event) => {
          // Several buttons open this; go back to the one that was used.
          event.preventDefault();
          opener.current?.focus();
        }}
        className={cn(
          "rounded-none border-0 bg-surface text-ink shadow-lift ring-0 max-lg:h-dvh max-lg:max-h-none max-lg:w-full max-lg:max-w-none",
          "lg:max-w-[70rem] lg:flex-row lg:rounded-xl",
          expanded ? "lg:h-[94vh] lg:max-h-none" : "lg:h-[min(40rem,90vh)]",
          "[&>button]:right-2 [&>button]:top-2 [&>button]:z-10 [&>button]:inline-flex [&>button]:size-11 [&>button]:items-center [&>button]:justify-center [&>button]:rounded-full [&>button]:bg-white [&>button]:text-ink [&>button]:opacity-100 [&>button]:hover:bg-brand-100 [&>button_svg]:size-5",
        )}
      >
        <PhotoStack
          images={tripPhotos(trip)}
          alt={trip.bus_name}
          labels={photoLabels}
          expanded={expanded}
          onToggleExpanded={() => setExpanded((value) => !value)}
          className={cn(
            "transition-colors duration-300",
            expanded
              ? "flex-1 bg-contrast-900 text-white"
              : "h-[46dvh] shrink-0 bg-brand-500 text-ink lg:h-auto lg:flex-1 lg:shrink",
          )}
        />

        <div
          className={cn(
            "min-h-0 flex-1 flex-col lg:w-[25rem] lg:flex-none",
            expanded ? "hidden" : "flex",
          )}
        >
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 pb-6 pt-5 lg:px-7 lg:pt-7">
            <div className="lg:pr-10">
              <DialogTitle className="font-display text-3xl font-bold leading-tight text-ink">{trip.bus_name}</DialogTitle>
              <DialogDescription className="mt-1 text-base text-muted">
                {trip.route_name}, {formatIsoDate(date)}
              </DialogDescription>
              {hasCabinVariants(trip) ? (
                <p className="mt-3 text-base">{t("details_modal.cabin_note")}</p>
              ) : null}
            </div>
            <div>
              <p className="ksb-time flex items-center gap-3 text-4xl leading-none">
                {String(trip.start_time).slice(0, 5)}
                <span className="h-0.5 w-8 bg-ink" aria-hidden="true" />
                {String(trip.end_time).slice(0, 5)}
              </p>
              <p className="mt-1.5 text-muted">
                {formatDurationMinutes(tripDurationMinutes(trip.start_time, trip.end_time), t)}
              </p>
            </div>
            {services.length > 0 ? (
              <ul className="columns-2 gap-6 border-t border-line pt-4">
                {services.map((service) => (
                  <li key={service} className="py-0.5">
                    {service}
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="space-y-5 border-t border-line pt-4" aria-busy={!stops && !error}>
              {stops ? (
                <>
                  <StopList
                    title={t("details_modal.pickup_points_title")}
                    stops={stops.filter(isPickup)}
                    emptyLabel={t("details_modal.not_updated")}
                  />
                  <StopList
                    title={t("details_modal.dropoff_points_title")}
                    stops={stops.filter(isDropoff)}
                    dropoff
                    emptyLabel={t("details_modal.not_updated")}
                  />
                </>
              ) : (
                <p className="text-muted">
                  {error ? t("details_modal.not_updated") : t("details_modal.loading_stops")}
                </p>
              )}
            </div>
          </div>

          <div className="ksb-safe-bottom flex shrink-0 items-center justify-between gap-5 border-t-2 border-ink px-5 pt-3 lg:px-7">
            <div>
              <p className="ksb-price text-3xl leading-none">
                {formatMoney(trip.effective_price ?? trip.price ?? 0, locale)}
              </p>
              {trip.has_surcharge ? (
                <p className="mt-1 text-sm">{t("trip_card.holiday_surcharge_badge")}</p>
              ) : null}
            </div>
            {hasSeats ? (
              <Link
                href={bookingHref}
                className="ksb-btn-primary flex-1"
                onClick={() => onOpenChange(false)}
              >
                {t("details_modal.book_now_button")}
              </Link>
            ) : (
              <span className="font-semibold text-muted">
                {trip.is_blocked && trip.block_type === "off_day"
                  ? t("trip_card.off_day_button")
                  : trip.is_departed
                    ? t("trip_card.departed_button")
                    : trip.is_booking_closed
                      ? t("trip_card.booking_closed_button")
                      : t("trip_card.sold_out_button")}
              </span>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Pile of photos in the trip row that opens the viewer. */
export function TripPhotosTrigger({ trip, className }) {
  const t = useTranslations("client.route_show");
  const photos = tripPhotos(trip);
  return (
    <DialogTrigger asChild>
      <button
        type="button"
        aria-label={t("details_modal.open_photos", { count: photos.length, bus: trip.bus_name })}
        className={cn("group shrink-0 cursor-pointer", className)}
      >
        <PhotoPile images={photos} sizes="9rem" className="w-full" />
      </button>
    </DialogTrigger>
  );
}

export function TripDetailTrigger() {
  const t = useTranslations("client.route_show");
  return (
    <DialogTrigger asChild>
      <button type="button" className="ksb-link min-h-[36px]">
        {t("trip_card.details_button")}
      </button>
    </DialogTrigger>
  );
}
