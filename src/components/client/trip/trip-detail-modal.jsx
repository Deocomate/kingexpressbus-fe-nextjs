"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Loader2 } from "lucide-react";
import { getTripDetail } from "@/services/booking-api";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";
import {
  FALLBACK_BUS_IMAGE,
  formatDurationMinutes,
  formatIsoDate,
  formatMoney,
  normalizeImageList,
  primaryBusImage,
  tripDurationMinutes,
} from "@/utils/client-format";
import { cn } from "@/utils/cn";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

function isPickup(stop) {
  return stop.stop_type === "pickup" || stop.stop_type === "both";
}

function isDropoff(stop) {
  return stop.stop_type === "dropoff" || stop.stop_type === "both";
}

function StopList({ title, stops, dropoff = false, emptyLabel }) {
  return (
    <div>
      <h4 className="mb-2 font-semibold">{title}</h4>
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
 * Trip detail dialog opened from a trip row.
 * Loads full trip detail (stops, images) when opened — search rows omit those fields.
 */
export function TripDetailModal({ trip, date, locale, hasSeats }) {
  const t = useTranslations("client.route_show");
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    setError(false);
    getTripDetail(trip.trip_id, date)
      .then((data) => {
        if (!cancelled) setDetail(data);
      })
      .catch(() => {
        if (!cancelled) {
          setDetail(null);
          setError(true);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, trip.trip_id, date]);

  const view = detail ?? trip;
  const images = useMemo(() => {
    const list = normalizeImageList(view.bus_images);
    if (list.length) return list;
    return [primaryBusImage(view, FALLBACK_BUS_IMAGE)];
  }, [view]);

  const pickupStops = (view.stops || []).filter(isPickup);
  const dropoffStops = (view.stops || []).filter(isDropoff);
  const price = view.effective_price ?? view.price ?? 0;
  const durationLabel = formatDurationMinutes(
    tripDurationMinutes(view.start_time, view.end_time),
    t,
  );
  const bookingHref = `${localePath(locale, CLIENT_ROUTES.booking)}?trip_id=${trip.trip_id}&date=${date}`;
  const canBook = hasSeats && !(view.is_blocked && view.block_type === "off_day");

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button type="button" className="ksb-link min-h-[36px]">
          {t("trip_card.details_button")}
        </button>
      </DialogTrigger>
      <DialogContent
        size="lg"
        className="overflow-hidden rounded-hero border-0 bg-surface text-ink shadow-lift ring-0"
      >
        <DialogHeader className="border-line bg-surface">
          <DialogTitle className="ksb-heading-sm">{view.bus_name}</DialogTitle>
          <DialogDescription className="text-base text-muted">
            {view.route_name}, {formatIsoDate(date)}
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="space-y-6">
          {loading ? (
            <div className="flex min-h-48 items-center justify-center">
              <Loader2
                className="h-7 w-7 animate-spin text-brand-700"
                aria-label={t("details_modal.title")}
              />
            </div>
          ) : (
            <>
              <div className="-mx-1 flex snap-x gap-2 overflow-x-auto px-1">
                {images.slice(0, 4).map((src) => (
                  <div
                    key={src}
                    className="relative aspect-[3/2] w-[85%] shrink-0 snap-start bg-panel sm:w-[60%]"
                  >
                    <Image
                      src={src}
                      alt={t("details_modal.bus_image_alt")}
                      fill
                      sizes="(min-width: 768px) 40vw, 85vw"
                      className="object-cover"
                    />
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="ksb-time flex items-center gap-3 text-4xl leading-none">
                    {String(view.start_time).slice(0, 5)}
                    <span className="h-0.5 w-8 bg-ink" aria-hidden="true" />
                    {String(view.end_time).slice(0, 5)}
                  </p>
                  <p className="mt-1 text-muted">{durationLabel}</p>
                </div>
                <div className="text-right">
                  <p className="ksb-price text-4xl leading-none">
                    {formatMoney(price, locale)}
                  </p>
                  {view.has_surcharge ? (
                    <p className="mt-1 text-sm">{t("trip_card.holiday_surcharge_badge")}</p>
                  ) : null}
                </div>
              </div>

              {(view.bus_services?.length ?? 0) > 0 ? (
                <p>{view.bus_services.join(", ")}</p>
              ) : null}

              {error ? (
                <p className="text-muted">{t("details_modal.not_updated")}</p>
              ) : (
                <div className="grid gap-6 border-t border-line pt-5 sm:grid-cols-2">
                  <StopList
                    title={t("details_modal.pickup_points_title")}
                    stops={pickupStops}
                    emptyLabel={t("details_modal.not_updated")}
                  />
                  <StopList
                    title={t("details_modal.dropoff_points_title")}
                    stops={dropoffStops}
                    dropoff
                    emptyLabel={t("details_modal.not_updated")}
                  />
                </div>
              )}
            </>
          )}
        </DialogBody>

        <DialogFooter className="border-line bg-surface">
          {canBook ? (
            <Link
              href={bookingHref}
              className="ksb-btn-primary w-full sm:w-auto"
              onClick={() => setOpen(false)}
            >
              {t("details_modal.book_now_button")}
            </Link>
          ) : (
            <span className="font-semibold text-muted">
              {t("trip_card.sold_out_button")}
            </span>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
