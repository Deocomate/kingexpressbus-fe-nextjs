"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Loader2, Search } from "lucide-react";
import { ApiError } from "@/services/api-base";
import { createBooking } from "@/services/booking-api";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";
import { BookingActionBar } from "@/components/client/booking/booking-action-bar";
import { BookingDetailSheet } from "@/components/client/booking/booking-detail-sheet";
import { BookingStopSection } from "@/components/client/booking/booking-stop-section";
import { LocateButton } from "@/components/client/booking/locate-button";
import { StopMap, useSettled } from "@/components/client/booking/stop-map";
import { Field } from "@/components/client/forms/field";
import { NumberStepper } from "@/components/client/forms/number-stepper";
import { PhoneCountryInput } from "@/components/client/forms/phone-country-input";
import { PriceSummary } from "@/components/client/booking/price-summary";
import {
  apiErrorMessage,
  clearFieldError,
  flagFieldError,
  formatBookingMoney as formatMoney,
  isDropoffStop,
  isPickupStop,
  toPriceBreakdown as toBreakdown,
} from "@/components/client/booking/booking-form-helpers";
import {
  contactErrorFromApi,
  validateContact,
} from "@/components/client/forms/contact-validation";
import { ContactNumberLink } from "@/components/client/ui/contact-number";
import { InfoTip } from "@/components/client/ui/info-tip";
import { getContactNumbers } from "@/utils/contact-numbers";
import { hasPoint, hotelPlace, stopPlace } from "@/utils/stop-map";
import { isHanoi } from "@/utils/hanoi";
import { cn } from "@/utils/cn";

// Customers only see "còn chỗ / hết chỗ", never the seat count.
const MAX_TICKETS_PER_BOOKING = 10;
// Below this the whole list is on screen and a search box only adds noise.
const STOP_SEARCH_FROM = 12;

/**
 * Client booking create form — trip/date come from the server page;
 * submits via POST /bookings and redirects to the signed success URL.
 */
export function BookingForm({ trip, date, locale, webProfile }) {
  const t = useTranslations("client.booking.create");
  const tCommon = useTranslations("client.common.stepper");
  const tStore = useTranslations("client.booking.store");
  const tPrice = useTranslations("client.booking.price_changed");
  const tContact = useTranslations("client.contact_check");
  const tRoute = useTranslations("client.route_show.mobile_bar");
  const router = useRouter();

  const availableSeats = Math.max(0, Number(trip.available_seats ?? 0));
  // The page may stay open past the booking cutoff: the server then answers 410.
  const [bookingClosed, setBookingClosed] = useState(Boolean(trip.is_booking_closed));
  const unavailable = bookingClosed || availableSeats <= 0;
  const stops = useMemo(
    () => (Array.isArray(trip.stops) ? trip.stops : []),
    [trip.stops],
  );
  const pickupStops = useMemo(() => stops.filter(isPickupStop), [stops]);
  const dropoffStops = useMemo(() => stops.filter(isDropoffStop), [stops]);
  const showStopSearch = pickupStops.length + dropoffStops.length >= STOP_SEARCH_FROM;

  const initialBreakdown = useMemo(
    () =>
      toBreakdown(
        trip.price_breakdown ?? {
          base_unit_price: trip.base_unit_price ?? trip.price ?? 0,
          global_surcharge_unit: 0,
          route_surcharge_unit: 0,
          final_unit_price:
            trip.effective_price ?? trip.price_breakdown?.final_unit_price ?? trip.price ?? 0,
          surcharge_reason_snapshot: null,
        },
      ),
    [trip],
  );

  const [quantity, setQuantity] = useState(1);
  const [breakdown, setBreakdown] = useState(initialBreakdown);
  const [priceChanged, setPriceChanged] = useState(false);

  const [pickupStopId, setPickupStopId] = useState("");
  // A single drop-off (e.g. every trip to Hà Nội) is preselected.
  const [dropoffStopId, setDropoffStopId] = useState(() =>
    dropoffStops.length === 1 ? String(dropoffStops[0].stop_id) : "",
  );
  const [hotelAddress, setHotelAddress] = useState("");
  const [stopSearch, setStopSearch] = useState("");
  const [mapView, setMapView] = useState("pickup");
  const [origin, setOrigin] = useState(null);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [notes, setNotes] = useState("");
  const onlinePaymentEnabled = webProfile?.online_payment_enabled !== false;
  const [paymentMethod, setPaymentMethod] = useState("cash_on_pickup");
  const [confirmInfo, setConfirmInfo] = useState(false);

  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [priceSheetOpen, setPriceSheetOpen] = useState(false);

  const isHotelPickup = pickupStopId === "hotel_pickup";
  const totalPrice = breakdown.finalUnitPrice * quantity;

  const pickupStop = pickupStops.find((s) => String(s.stop_id) === pickupStopId);
  const dropoffStop = dropoffStops.find((s) => String(s.stop_id) === dropoffStopId);
  const pickupLabel = isHotelPickup
    ? hotelAddress.trim() || t("pickup_at_hotel")
    : (pickupStop?.name ?? t("not_selected"));
  const dropoffLabel = dropoffStop?.name ?? t("not_selected");

  const settledHotel = useSettled(hotelAddress);
  const pickupPlace = isHotelPickup
    ? hotelPlace(settledHotel, t("hotel_area"))
    : stopPlace(pickupStop, pickupStop?.province_name ?? trip.start_province_name);
  const dropoffPlace = stopPlace(
    dropoffStop,
    dropoffStop?.province_name ?? trip.end_province_name,
  );

  const requireEmail = paymentMethod === "online_banking";
  const contactFieldId = { email: "customer_email", phone: "phone-input-wrapper" };

  const policyHref = `${localePath(locale, CLIENT_ROUTES.page)}/chinh-sach`;
  const termsHtml = t.raw("terms_agreement").replace(":link", policyHref);

  function selectPickup(id) {
    setPickupStopId(id);
    setMapView("pickup");
    clearFieldError("pickup-stops-container");
  }
  function selectDropoff(id) {
    setDropoffStopId(id);
    setMapView("dropoff");
    clearFieldError("dropoff-stops-container");
  }

  function validate() {
    if (!pickupStopId) {
      flagFieldError("pickup-stops-container");
      return t("frontend_pickup_required");
    }
    if (isHotelPickup && !hotelAddress.trim()) {
      flagFieldError("hotel_pickup_address");
      return t("frontend_hotel_address_required");
    }
    if (!dropoffStopId) {
      flagFieldError("dropoff-stops-container");
      return t("frontend_dropoff_required");
    }
    if (!customerName.trim()) {
      flagFieldError("customer_name");
      return t("frontend_name_required");
    }
    const contactError = validateContact({
      email: customerEmail,
      phone: customerPhone,
      requireEmail,
    });
    if (contactError) {
      flagFieldError(contactFieldId[contactError.field]);
      return tContact(contactError.code);
    }
    if (!confirmInfo) {
      flagFieldError("confirm-info-row");
      return t("frontend_confirm_required");
    }
    return null;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError(null);
    setPriceChanged(false);

    const validationError = validate();
    if (validationError) {
      setFormError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      const result = await createBooking({
        trip_id: trip.trip_id,
        booking_date: date,
        quantity,
        customer_name: customerName.trim(),
        customer_phone: customerPhone || null,
        customer_email: customerEmail.trim() || null,
        dropoff_stop_id: Number(dropoffStopId),
        total_price: totalPrice,
        payment_method: paymentMethod,
        pickup_stop_id: isHotelPickup ? null : Number(pickupStopId),
        is_hotel_pickup: isHotelPickup,
        hotel_pickup_address: isHotelPickup ? hotelAddress.trim() : null,
        notes: notes.trim() || null,
      });

      if (result?.success_url) {
        window.location.assign(result.success_url);
        return;
      }
      router.push(localePath(locale, CLIENT_ROUTES.home));
    } catch (err) {
      if (
        err instanceof ApiError &&
        err.status === 409 &&
        err.body?.error === "price_changed"
      ) {
        const next = toBreakdown(err.body.breakdown);
        if (err.body.breakdown?.server_total != null && next.finalUnitPrice <= 0) {
          const qty = Number(err.body.breakdown.quantity ?? quantity) || 1;
          next.finalUnitPrice = Math.round(
            Number(err.body.breakdown.server_total) / qty,
          );
        }
        setBreakdown(next);
        setPriceChanged(true);
        setFormError(tPrice("description"));
        return;
      }

      if (err instanceof ApiError && err.status === 410) {
        // The notice sits at the top of the form, far from the submit button.
        setBookingClosed(true);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      const contactError = contactErrorFromApi(err);
      if (contactError) {
        flagFieldError(contactFieldId[contactError.field]);
        setFormError(tContact(contactError.code));
        return;
      }

      const message = apiErrorMessage(
        err,
        err instanceof ApiError && err.status === 400
          ? tStore("system_error")
          : t("general_validation_error"),
      );
      setFormError(message);
    } finally {
      setSubmitting(false);
    }
  }

  const submitLabel = priceChanged ? tPrice("confirm_new_price") : t("submit_button");
  const paymentMethods = [
    onlinePaymentEnabled && {
      key: "online_banking",
      label: t("payment_online_label"),
      description: t("payment_online_desc"),
      how: t("payment_online_how"),
    },
    {
      key: "cash_on_pickup",
      label: t("payment_cash_label"),
      description: t("payment_cash_desc"),
    },
  ].filter(Boolean);

  const summary = (
    <>
      <dl className="mb-5 space-y-3">
        <SummaryStop label={t("pickup_label")} value={pickupLabel} />
        <SummaryStop label={t("dropoff_label")} value={dropoffLabel} dropoff />
      </dl>
      <PriceSummary
        {...breakdown}
        quantity={quantity}
        totalPrice={totalPrice}
        locale={locale}
      />
    </>
  );

  return (
    <>
      <form
        id="booking-form"
        className="ksb-container pb-12 lg:pt-10"
        onSubmit={handleSubmit}
        onChange={() => {
          if (formError && !priceChanged) setFormError(null);
        }}
        noValidate
      >
        {formError && (
          <div
            className="sticky top-14 z-search -mx-4 mb-4 border-l-4 border-danger bg-rose-50 px-4 py-3 sm:mx-0 lg:top-16"
            role="alert"
          >
            <p>
              {priceChanged ? <strong>{tPrice("title")}. </strong> : null}
              {formError}
            </p>
            {priceChanged && (
              <p className="mt-1 font-semibold">{tPrice("confirm_new_price")}</p>
            )}
          </div>
        )}

        {unavailable ? (
          <div
            className="ksb-alert-box my-4 flex flex-wrap items-center gap-x-6 gap-y-2 lg:mb-8 lg:mt-0"
            role="alert"
          >
            <p>{bookingClosed ? t("booking_closed") : t("sold_out")}</p>
            <Link
              href={`${localePath(locale, CLIENT_ROUTES.routesIndex)}/${trip.route_slug}?date=${date}`}
              className="ksb-link min-h-[36px]"
            >
              {tRoute("view_trips")}
            </Link>
          </div>
        ) : null}

        <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:gap-12">
          <StopMap
            view={mapView}
            onViewChange={setMapView}
            pickup={pickupPlace}
            dropoff={dropoffPlace}
            missing={Boolean(mapView === "dropoff" ? dropoffStop : pickupStop)}
            cityQuery={
              (mapView === "dropoff"
                ? trip.end_province_name
                : trip.start_province_name) ?? "Việt Nam"
            }
            locale={locale}
            className="sticky top-14 z-elevated -mx-4 h-[17rem] self-start border-b sm:-mx-6 lg:order-last lg:mx-0 lg:h-[min(38rem,calc(100vh-6rem))] lg:top-16"
          />

          <div className="min-w-0 space-y-8 pt-6 lg:pt-0">
            {showStopSearch && (
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={stopSearch}
                  onChange={(e) => setStopSearch(e.target.value)}
                  placeholder={t("search_stop_placeholder")}
                  aria-label={t("search_stop_placeholder")}
                  className="ksb-form-control w-full px-3 pl-10"
                  autoComplete="off"
                />
              </div>
            )}

            <fieldset className="min-w-0">
              <legend className="ksb-heading-sm mb-2">{t("pickup_label")}</legend>
              {pickupStops.some(hasPoint) && (
                <LocateButton origin={origin} onLocate={setOrigin} />
              )}
              <div id="pickup-stops-container">
                {trip.available_hotel_pickup && (
                  <div
                    className={cn(
                      "mb-2 border-b border-line",
                      isHotelPickup && "bg-brand-100",
                    )}
                  >
                    <label
                      className={cn(
                        "ksb-choice pl-3",
                        isHotelPickup && "ksb-choice--selected",
                      )}
                    >
                      <input
                        type="radio"
                        name="pickup_stop_id"
                        value="hotel_pickup"
                        checked={isHotelPickup}
                        onChange={() => selectPickup("hotel_pickup")}
                        onClick={() => selectPickup("hotel_pickup")}
                        className="sr-only"
                      />
                      <span className="ksb-radio" aria-hidden="true" />
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium">{t("pickup_at_hotel")}</span>
                        <span className="block text-sm text-muted">
                          {t("hotel_pickup_hanoi_only")}
                        </span>
                      </span>
                    </label>
                    {isHotelPickup && (
                      <div className="px-3 pb-4 pl-11">
                        <input
                          id="hotel_pickup_address"
                          type="text"
                          value={hotelAddress}
                          onChange={(e) => {
                            setHotelAddress(e.target.value);
                            setMapView("pickup");
                            clearFieldError("hotel_pickup_address");
                          }}
                          aria-label={t("hotel_address_label")}
                          placeholder={t("hotel_address_placeholder")}
                          className="ksb-form-control w-full px-3"
                        />
                      </div>
                    )}
                  </div>
                )}
                <BookingStopSection
                  stops={pickupStops}
                  dataType="pickup"
                  selectedId={pickupStopId}
                  searchQuery={stopSearch}
                  onSelect={selectPickup}
                  origin={origin}
                  locale={locale}
                />
              </div>
            </fieldset>

            <fieldset className="min-w-0">
              <legend className="ksb-heading-sm mb-2">{t("dropoff_label")}</legend>
              <div id="dropoff-stops-container">
                <BookingStopSection
                  stops={dropoffStops}
                  dataType="dropoff"
                  selectedId={dropoffStopId}
                  searchQuery={stopSearch}
                  onSelect={selectDropoff}
                />
              </div>
              {isHanoi(trip.end_province_name) && dropoffStops.length > 0 && (
                <p className="ksb-note mt-3">
                  {t("hanoi_dropoff_note", {
                    places: dropoffStops.map((s) => s.name).join(", "),
                  })}
                </p>
              )}
            </fieldset>
          </div>
        </div>

        <div className="mt-10 grid gap-12 border-t-2 border-ink pt-8 lg:mt-14 xl:grid-cols-[minmax(0,1fr)_22rem] xl:gap-20">
          <div className="min-w-0 space-y-10">
            <section>
              <h2 className="ksb-heading-md mb-6">{t("passenger_info_title")}</h2>
              <NumberStepper
                className="mb-6 border-y border-line py-4"
                label={t("quantity_label")}
                value={quantity}
                // Not capped at the real seats left: the count is never revealed
                // to customers; the server rejects a quantity it cannot seat.
                min={1}
                max={MAX_TICKETS_PER_BOOKING}
                onChange={setQuantity}
                decreaseLabel={tCommon("decrease")}
                increaseLabel={tCommon("increase")}
              />
              <div className="grid gap-x-6 gap-y-5 md:grid-cols-2">
                <Field label={t("name_label")} htmlFor="customer_name">
                  <input
                    id="customer_name"
                    type="text"
                    autoComplete="name"
                    value={customerName}
                    onChange={(e) => {
                      setCustomerName(e.target.value);
                      clearFieldError("customer_name");
                    }}
                    className="ksb-form-control w-full px-3"
                    required
                  />
                </Field>
                <Field
                  label={
                    <OptionalLabel
                      text={tContact("whatsapp_label")}
                      optional={requireEmail && tContact("optional")}
                    />
                  }
                >
                  <PhoneCountryInput
                    id="phone-input-wrapper"
                    placeholder=""
                    onChange={(value) => {
                      setCustomerPhone(value);
                      clearFieldError("phone-input-wrapper");
                    }}
                  />
                </Field>
                <Field
                  htmlFor="customer_email"
                  label={
                    <OptionalLabel
                      text={t("email_label")}
                      optional={!requireEmail && tContact("optional")}
                    />
                  }
                  hint={requireEmail ? tContact("hint_online") : tContact("hint_cash")}
                >
                  <input
                    id="customer_email"
                    type="email"
                    autoComplete="email"
                    value={customerEmail}
                    onChange={(e) => {
                      setCustomerEmail(e.target.value);
                      clearFieldError("customer_email");
                    }}
                    className="ksb-form-control w-full px-3"
                    required={requireEmail}
                  />
                </Field>
                <Field
                  htmlFor="notes"
                  label={
                    <OptionalLabel
                      text={t("notes_label")}
                      optional={tContact("optional")}
                    />
                  }
                >
                  <textarea
                    id="notes"
                    rows={1}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={t("notes_placeholder")}
                    className="ksb-form-control block w-full px-3 py-3"
                  />
                </Field>
              </div>
            </section>

            <fieldset className="min-w-0">
              <legend className="ksb-heading-md mb-4">{t("payment_method_title")}</legend>
              <div className="divide-y divide-line border-y border-line">
                {paymentMethods.map((method) => {
                  const selected = paymentMethod === method.key;
                  return (
                    <div
                      key={method.key}
                      className={cn(selected && "bg-brand-100")}
                    >
                      <label
                        className={cn(
                          "ksb-choice pl-3",
                          selected && "ksb-choice--selected",
                        )}
                      >
                        <input
                          type="radio"
                          name="payment_method"
                          value={method.key}
                          checked={selected}
                          onChange={() => setPaymentMethod(method.key)}
                          className="sr-only"
                        />
                        <span className="ksb-radio" aria-hidden="true" />
                        <span className="flex-1">
                          <span className="block text-lg font-semibold leading-tight">
                            {method.label}
                          </span>
                          <span className="mt-1 block">{method.description}</span>
                        </span>
                      </label>
                      {method.how ? (
                        <p className="-mt-1 pb-3 pl-11 pr-3">
                          {method.how}{" "}
                          <InfoTip text={t("payment_online_foreign_label")}>
                            {t("payment_online_foreign")}
                          </InfoTip>
                        </p>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </fieldset>

            <div>
              <label
                id="confirm-info-row"
                htmlFor="confirm_info"
                className="flex min-h-[48px] cursor-pointer items-center gap-3"
              >
                <input
                  id="confirm_info"
                  type="checkbox"
                  checked={confirmInfo}
                  onChange={(e) => {
                    setConfirmInfo(e.target.checked);
                    clearFieldError("confirm-info-row");
                  }}
                  className="h-6 w-6 shrink-0 accent-brand-700"
                />
                <span className="font-medium">{t("confirm_info_label")}</span>
              </label>
              <p
                className="mt-2 text-sm text-muted [&_a]:font-semibold [&_a]:text-brand-700 [&_a]:underline"
                dangerouslySetInnerHTML={{ __html: termsHtml }}
              />
              <button
                type="submit"
                disabled={submitting || unavailable}
                className="ksb-btn-primary mt-6 hidden min-h-[56px] px-10 text-lg xl:inline-flex"
              >
                {submitLabel}
                {submitting ? (
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                ) : null}
              </button>
            </div>
          </div>

          <aside className="sticky-summary self-start">
            <div className="hidden xl:block">{summary}</div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-1 xl:mt-8 xl:border-t xl:border-line xl:pt-4">
              <h2 className="w-full font-semibold">{t("support_title")}</h2>
              {getContactNumbers(webProfile).map((contact) => (
                <ContactNumberLink
                  key={contact.key}
                  contact={contact}
                  className="inline-flex min-h-[40px] items-center gap-2 underline-offset-4 hover:underline"
                />
              ))}
              {webProfile?.zalo_url && (
                <a
                  href={webProfile.zalo_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[40px] items-center font-semibold underline-offset-4 hover:underline"
                >
                  Zalo
                </a>
              )}
            </div>
          </aside>
        </div>
      </form>

      <BookingActionBar
        totalDisplay={formatMoney(totalPrice, locale)}
        totalLabel={t("mobile_total_label")}
        viewDetailsLabel={t("view_price_details")}
        submitLabel={submitLabel}
        formId="booking-form"
        onOpenDetails={() => setPriceSheetOpen(true)}
        disabled={unavailable}
        submitting={submitting}
      />

      <BookingDetailSheet
        open={priceSheetOpen}
        onClose={() => setPriceSheetOpen(false)}
        title={t("price_details_title")}
        closeLabel={t("hide_price_details")}
      >
        {summary}
      </BookingDetailSheet>
    </>
  );
}

function OptionalLabel({ text, optional }) {
  return (
    <>
      {text}
      {optional ? <span className="font-normal text-muted"> {optional}</span> : null}
    </>
  );
}

function SummaryStop({ label, value, dropoff = false }) {
  return (
    <div className="grid grid-cols-[1rem_minmax(0,1fr)] gap-x-3">
      <dt className="col-start-2 text-sm text-muted">{label}</dt>
      <dd className="contents">
        <span
          className={cn(
            "mt-1 h-4 w-4 rounded-full border-[3px]",
            dropoff ? "border-dropoff bg-dropoff" : "border-ink",
          )}
          aria-hidden="true"
        />
        <span className="font-semibold leading-snug">{value}</span>
      </dd>
    </div>
  );
}
