import { getTranslations, setRequestLocale } from "next-intl/server";
import { getSignedBooking, getTripDetail } from "@/services/booking-api";
import { getWebProfile } from "@/services/client-api";
import { parseBookingNotes } from "@/utils/booking-notes";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";
import {
  BookingPaymentStatusProvider,
  PaymentHeroBanner,
  PaymentSidebarNote,
  PaymentStatusBadge,
} from "@/components/client/booking/payment-status-poller";
import { BookingSuccessAccountCta } from "@/components/client/booking/booking-success-account-cta";
import { TravelArt, artForRoute } from "@/components/client/travel/travel-art";
import { ContactNumberLink } from "@/components/client/ui/contact-number";
import { buildPageMetadata } from "@/lib/seo";
import { formatMoney } from "@/utils/client-format";
import { getContactNumbers } from "@/utils/contact-numbers";
import { cn } from "@/utils/cn";
import { escapeHtml } from "@/utils/escape-html";
import { hotelPlace, placeUrl, stopPlace } from "@/utils/stop-map";

function formatDate(iso) {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}
function findStop(stops, id) {
  if (id == null) return null;
  return stops.find((s) => s.stop_id === id) ?? null;
}

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({
    locale,
    namespace: "client.booking.success",
  });
  return buildPageMetadata({
    title: t("meta_title"),
    description: t("meta_description"),
    locale,
    path: CLIENT_ROUTES.booking,
    noIndex: true,
  });
}

export default async function BookingSuccessPage({ params, searchParams }) {
  const { locale, bookingId } = await params;
  const {
    expires,
    signature,
    sepay_returned: sepayReturned,
  } = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("client.booking.success");
  const tContact = await getTranslations("client.contact");
  const tCreate = await getTranslations("client.booking.create");
  const tCommon = await getTranslations("client.booking.common");
  if (!expires || !signature) {
    return (
      <main className="ksb-container ksb-section ">
        <p className="ksb-heading-md">{t("load_error")}</p>
      </main>
    );
  }
  let booking;
  try {
    booking = await getSignedBooking(Number(bookingId), expires, signature);
  } catch {
    return (
      <main className="ksb-container ksb-section ">
        <p className="ksb-heading-md">
          {t("load_error")}
        </p>
      </main>
    );
  }
  const [webProfile, trip] = await Promise.all([
    getWebProfile(),
    getTripDetail(booking.trip_id, booking.booking_date).catch(() => null),
  ]);
  const isPaid = booking.payment_status === "paid";
  const isOnlineBanking = booking.payment_method === "online_banking";
  const isAwaitingPaymentRequest = isOnlineBanking && !isPaid;
  const pickupStop = findStop(trip?.stops ?? [], booking.pickup_stop_id);
  const dropoffStop = findStop(trip?.stops ?? [], booking.dropoff_stop_id);
  const { hotelPickupAddress } = parseBookingNotes(booking.notes);
  const pickupName = hotelPickupAddress
    ? tCreate("pickup_at_hotel")
    : (pickupStop?.name ?? tCommon("updating"));
  const pickupAddress = hotelPickupAddress ?? pickupStop?.address ?? "";
  const pickupPlace = hotelPickupAddress
    ? hotelPlace(hotelPickupAddress, pickupName)
    : pickupStop && stopPlace(pickupStop);
  const dropoffPlace = dropoffStop && stopPlace(dropoffStop);
  const online = isAwaitingPaymentRequest ? "_online" : "";
  const isVerifying = isAwaitingPaymentRequest && sepayReturned === "1";
  const hotlineDisplay = webProfile.hotline ?? "0865 095 066";
  const contactNumbers = getContactNumbers({
    ...webProfile,
    hotline: hotlineDisplay,
  });
  const pickupTime = (booking.pickup_time ?? trip?.start_time)?.slice(0, 5);
  const steps = [1, 2].map((n) => ({
    title: t(`next_step_${n}${online}_title`),
    desc: t(`next_step_${n}${online}_desc`, { time: pickupTime ?? "--:--" }),
  }));

  return (
    <BookingPaymentStatusProvider
      code={booking.booking_code}
      initialPaid={isPaid}
      pollingEnabled={isAwaitingPaymentRequest}
    >
      <main>
        <section className="ksb-hero">
          <div className="ksb-container flex flex-wrap items-end justify-between gap-x-12 gap-y-6 py-8 md:py-12">
            <div>
              <h1 className="ksb-heading-lg">{t("title")}</h1>
              {booking.customer_email ? (
                <p
                  className="mt-2 max-w-xl text-lg"
                  dangerouslySetInnerHTML={{
                    __html: t
                      .raw("thank_you_message")
                      .replace(":email", escapeHtml(booking.customer_email)),
                  }}
                />
              ) : null}
            </div>
            <div className="flex items-center gap-5">
              <TravelArt
                name={artForRoute(trip?.route_name)}
                className="ksb-stamp w-20 md:w-24"
              />
              <div>
                <p>{t("booking_code_label")}</p>
                <p className="ksb-time break-all text-4xl leading-none">
                  {booking.booking_code}
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="ksb-section">
          <div className="ksb-container grid gap-12 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-20">
            <div className="min-w-0">
              <PaymentHeroBanner
                initialPaid={isPaid}
                isOnlineBanking={isOnlineBanking}
                verifying={isVerifying}
              />
              <h2 className="ksb-heading-md">{trip?.route_name ?? tCommon("updating")}</h2>
              <p className="mt-1 text-muted">
                {trip?.bus_name ?? t("bus_name_fallback")}, {booking.quantity} {t("tickets")}
                {(booking.extra_tickets ?? []).map((extra) => (
                  <span key={extra.trip_id} className="block">
                    {extra.bus_name}, {extra.quantity} {t("tickets")}
                  </span>
                ))}
              </p>
              <p className="ksb-time mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-5xl leading-none">
                {trip?.start_time.slice(0, 5) ?? "--:--"}
                <span className="h-0.5 w-10 bg-ink" aria-hidden="true" />
                {trip?.end_time.slice(0, 5) ?? "--:--"}
                <span className="text-2xl">{formatDate(booking.booking_date)}</span>
              </p>

              {pickupTime && pickupTime !== trip?.start_time?.slice(0, 5) ? (
                <p className="mt-3 text-lg font-semibold">
                  {t("pickup_time", { time: pickupTime })}
                </p>
              ) : null}

              <ol className="mt-8 border-t border-line">
                <StopRow
                  label={t("pickup_point")}
                  name={pickupName}
                  address={pickupAddress}
                  place={pickupPlace}
                  mapLabel={tContact("view_map")}
                />
                <StopRow
                  label={t("dropoff_point")}
                  name={dropoffStop?.name ?? tCommon("updating")}
                  address={dropoffStop?.address}
                  place={dropoffPlace}
                  mapLabel={tContact("view_map")}
                  dropoff
                />
              </ol>

              <h2 className="ksb-heading-sm mb-4 mt-12">{t("next_steps_title")}</h2>
              <ol className="space-y-5">
                {steps.map((step, index) => (
                  <li key={step.title} className="flex gap-4">
                    <span className="ksb-time w-6 shrink-0 text-3xl leading-none" aria-hidden="true">
                      {index + 1}
                    </span>
                    <div>
                      <p className="font-semibold">{step.title}</p>
                      <p className="text-muted">{step.desc}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <aside className="space-y-10">
              <section>
                <dl className="ksb-facts">
                  <div>
                    <dt>{t("total_price")}</dt>
                    <dd className="ksb-price text-3xl leading-none">
                      {booking.total_price
                        ? formatMoney(booking.total_price, locale)
                        : tCreate("summary_contact_price")}
                    </dd>
                  </div>
                  <div>
                    <dt>{t("payment_method")}</dt>
                    <dd>
                      {isOnlineBanking
                        ? t("payment_method_online")
                        : t("payment_method_cash")}
                    </dd>
                  </div>
                  <div>
                    <dt>{t("payment_status")}</dt>
                    <dd>
                      <PaymentStatusBadge initialPaid={isPaid} />
                    </dd>
                  </div>
                  <div>
                    <dt>{t("passenger_name")}</dt>
                    <dd>{booking.customer_name}</dd>
                  </div>
                  {booking.customer_phone ? (
                    <div>
                      <dt>{t("passenger_phone")}</dt>
                      <dd>{booking.customer_phone}</dd>
                    </div>
                  ) : null}
                  {booking.customer_email ? (
                    <div>
                      <dt>{t("passenger_email")}</dt>
                      <dd className="break-all">{booking.customer_email}</dd>
                    </div>
                  ) : null}
                </dl>
                {isAwaitingPaymentRequest ? (
                  <PaymentSidebarNote initialPaid={isPaid} />
                ) : null}
              </section>

              <BookingSuccessAccountCta
                locale={locale}
                email={booking.customer_email}
                name={booking.customer_name}
              />

              <section className="border-t border-line pt-5">
                <h2 className="ksb-heading-sm">{t("support_title")}</h2>
                <div className="mt-2">
                  {contactNumbers.map((contact) => (
                    <ContactNumberLink
                      key={contact.key}
                      contact={contact}
                      className="flex min-h-[44px] items-center gap-2 hover:underline"
                    />
                  ))}
                </div>
                <a
                  href={localePath(locale, CLIENT_ROUTES.routesIndex)}
                  className="ksb-link mt-4"
                >
                  {t("other_routes_title")}
                </a>
              </section>
            </aside>
          </div>
        </section>
      </main>
    </BookingPaymentStatusProvider>
  );
}

function StopRow({ label, name, address, place, mapLabel, dropoff = false }) {
  return (
    <li className="flex items-start gap-3 border-b border-line py-4">
      <span
        className={cn(
          "mt-1 h-4 w-4 shrink-0 rounded-full border-[3px]",
          dropoff ? "border-dropoff bg-dropoff" : "border-ink",
        )}
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1">
        <p className="text-muted">{label}</p>
        <p className="text-lg font-semibold">{name}</p>
        {address && address !== name ? <p className="text-muted">{address}</p> : null}
      </div>
      {place ? (
        <a
          href={placeUrl(place)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${mapLabel}: ${name}`}
          className="ksb-link shrink-0"
        >
          {mapLabel}
        </a>
      ) : null}
    </li>
  );
}
