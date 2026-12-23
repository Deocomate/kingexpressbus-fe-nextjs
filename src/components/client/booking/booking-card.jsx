"use client";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";
import { formatIsoDate, formatMoney } from "@/utils/client-format";

/**
 * One booking as a row in the account page.
 * Takes an explicit view-model (route name, pickup/dropoff labels) rather
 * than the raw Booking API type, which does not include those labels.
 */
export function BookingCard({ locale, booking, type = "history" }) {
  const t = useTranslations("client.booking_card");
  const tCommon = useTranslations("client.common");
  const routesHref = localePath(locale, CLIENT_ROUTES.routesIndex);
  const cancelled = booking.status === "cancelled";
  return (
    <article className="grid gap-x-8 gap-y-3 border-b border-line py-6 sm:grid-cols-[7rem_minmax(0,1fr)_auto]">
      <div className="flex items-baseline gap-3 sm:block">
        <p className="ksb-time text-2xl leading-none">{formatIsoDate(booking.bookingDate)}</p>
        {booking.startTime ? <p className="text-muted sm:mt-1">{booking.startTime}</p> : null}
      </div>
      <div className="min-w-0">
        <h3 className="ksb-heading-sm">{booking.routeName}</h3>
        <p className="mt-1">
          {booking.pickupName ?? tCommon("not_available")}
          <span className="mx-2 inline-block h-0.5 w-5 bg-ink align-middle" aria-hidden="true" />
          {booking.dropoffName ?? tCommon("not_available")}
        </p>
        <p className="mt-1 text-muted">
          #{booking.bookingCode} ·{" "}
          <span className={cancelled ? "text-danger" : "font-semibold text-ink"}>
            {t.has(`status.${booking.status}`) ? t(`status.${booking.status}`) : booking.status}
          </span>
        </p>
      </div>
      <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end sm:justify-start">
        <p className="ksb-price text-2xl leading-none">
          {formatMoney(booking.totalPrice, locale)}
        </p>
        {booking.routeSlug ? (
          <Link href={`${routesHref}/${booking.routeSlug}`} className="ksb-link">
            {type === "upcoming" ? t("actions.details") : t("actions.rebook")}
          </Link>
        ) : null}
      </div>
    </article>
  );
}
