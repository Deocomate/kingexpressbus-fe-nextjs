"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Loader2,
  MapPin,
  Minus,
  Plus,
  Search,
} from "lucide-react";
import { ApiError } from "@/services/api-base";
import { createBooking } from "@/services/booking-api";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";
import { BookingActionBar } from "@/components/client/booking/booking-action-bar";
import { BookingDetailSheet } from "@/components/client/booking/booking-detail-sheet";
import { BookingLayout } from "@/components/client/booking/booking-layout";
import { BookingStopSection } from "@/components/client/booking/booking-stop-section";
import { PhoneCountryInput } from "@/components/client/forms/phone-country-input";
import { PriceSummary } from "@/components/client/booking/price-summary";
import {
  apiErrorMessage,
  clearFieldError,
  flagFieldError,
  formatBookingDate as formatDate,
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
import { getContactNumbers } from "@/utils/contact-numbers";
import { isHanoi } from "@/utils/hanoi";

// Customers only see "còn chỗ / hết chỗ", never the seat count.
const MAX_TICKETS_PER_BOOKING = 10;

/**
 * Client booking create form — trip/date come from the server page;
 * submits via POST /bookings and redirects to the signed success URL.
 */
export function BookingForm({ trip, date, locale, webProfile }) {
  const t = useTranslations("client.booking.create");
  const tStore = useTranslations("client.booking.store");
  const tPrice = useTranslations("client.booking.price_changed");
  const tContact = useTranslations("client.contact_check");
  const router = useRouter();

  const availableSeats = Math.max(0, Number(trip.available_seats ?? 0));
  const stops = Array.isArray(trip.stops) ? trip.stops : [];
  const pickupStops = useMemo(() => stops.filter(isPickupStop), [stops]);
  const dropoffStops = useMemo(() => stops.filter(isDropoffStop), [stops]);
  const showStopSearch = pickupStops.length + dropoffStops.length > 6;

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

  const pickupLabel = isHotelPickup
    ? t("pickup_at_hotel")
    : (pickupStops.find((s) => String(s.stop_id) === pickupStopId)?.name ??
      t("not_selected"));
  const dropoffLabel =
    dropoffStops.find((s) => String(s.stop_id) === dropoffStopId)?.name ??
    t("not_selected");

  const step2Done = Boolean(pickupStopId) && Boolean(dropoffStopId);
  const requireEmail = paymentMethod === "online_banking";
  const step3Done =
    Boolean(customerName.trim()) &&
    !validateContact({
      email: customerEmail,
      phone: customerPhone,
      requireEmail,
    });
  const contactFieldId = { email: "customer_email", phone: "phone-input-wrapper" };

  const policyHref = `${localePath(locale, CLIENT_ROUTES.page)}/chinh-sach`;
  const termsHtml = t.raw("terms_agreement").replace(":link", policyHref);

  function changeQuantity(next) {
    // Not capped at the real seats left: the count is never revealed to
    // customers; the server rejects a quantity it cannot seat.
    const max = MAX_TICKETS_PER_BOOKING;
    setQuantity(Math.min(max, Math.max(1, next)));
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

  return (
    <>
      <section className="ksb-section-compact border-b border-line bg-surface px-4 py-4">
        <div className="ksb-container">
          <div className="step-progress ksb-booking-step mx-auto max-w-lg">
            <div className="step-item">
              <div className="step-circle active">1</div>
              <span className="step-label active">{t("step_trip")}</span>
            </div>
            <div className="step-item">
              <div
                className={`step-circle ${step2Done ? "active" : "pending"}`}
              >
                2
              </div>
              <span className={`step-label ${step2Done ? "active" : ""}`}>
                {t("step_passenger")}
              </span>
            </div>
            <div className="step-item">
              <div
                className={`step-circle ${step3Done ? "active" : "pending"}`}
              >
                3
              </div>
              <span className={`step-label ${step3Done ? "active" : ""}`}>
                {t("step_confirm")}
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="ksb-section ksb-section-band px-4 pb-28 xl:pb-16">
        <BookingLayout
          className="ksb-container"
          main={
            <form
              id="booking-form"
              className="space-y-6"
              onSubmit={handleSubmit}
              noValidate
            >
            {formError && (
              <div
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-red-700"
                role="alert"
              >
                <strong className="font-bold">
                  {priceChanged ? tPrice("title") : t("validation_error_title")}
                </strong>
                <p className="mt-2">{formError}</p>
                {priceChanged && (
                  <p className="mt-2 text-sm font-semibold text-brand-800">
                    {tPrice("confirm_new_price")}
                  </p>
                )}
              </div>
            )}

            <section className="booking-panel space-y-5 p-5 md:p-6">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-sm text-white">
                  1
                </span>
                {t("trip_info_title")}
              </h2>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div>
                  <label
                    htmlFor="booking_date"
                    className="mb-2 block text-sm font-semibold text-ink"
                  >
                    {t("departure_date_label")}
                  </label>
                  <div className="relative">
                    <CalendarDays
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                      aria-hidden="true"
                    />
                    <input
                      id="booking_date"
                      type="text"
                      readOnly
                      value={formatDate(date)}
                      className="ksb-form-control w-full px-3 py-3 pl-10 text-base"
                    />
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="quantity"
                    className="mb-2 block text-sm font-semibold text-ink"
                  >
                    {t("quantity_label")}
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex items-center rounded-lg border border-line-strong bg-panel p-1">
                      <button
                        type="button"
                        aria-label="-"
                        className="quantity-btn flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-surface text-ink"
                        onClick={() => changeQuantity(quantity - 1)}
                        disabled={quantity <= 1}
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <div className="flex w-16 flex-col items-center justify-center">
                        <input
                          id="quantity"
                          type="number"
                          readOnly
                          value={quantity}
                          className="w-full border-0 bg-transparent p-0 text-center text-xl font-bold text-ink focus:ring-0"
                        />
                        <span className="-mt-1 text-[10px] uppercase tracking-wide text-muted">
                          {t("tickets_unit")}
                        </span>
                      </div>
                      <button
                        type="button"
                        aria-label="+"
                        className="quantity-btn flex h-10 w-10 items-center justify-center rounded-lg bg-brand-600 text-white"
                        onClick={() => changeQuantity(quantity + 1)}
                        disabled={quantity >= MAX_TICKETS_PER_BOOKING}
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="inline-flex items-center gap-1.5 rounded-lg border border-green-100 bg-green-50 px-3 py-2 text-xs font-medium text-green-700">
                      {availableSeats > 0 ? t("seats_available") : t("sold_out")}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section className="booking-panel space-y-5 p-5 md:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-sm text-white">
                    2
                  </span>
                  {t("location_title")}
                </h2>
                {showStopSearch && (
                  <div className="relative w-full sm:w-64">
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={stopSearch}
                      onChange={(e) => setStopSearch(e.target.value)}
                      placeholder={t("search_stop_placeholder")}
                      className="ksb-form-control w-full px-3 py-2 pl-9 text-sm"
                      autoComplete="off"
                    />
                  </div>
                )}
              </div>

              <fieldset>
                <legend className="mb-3 block text-sm font-semibold text-ink">
                  <MapPin className="mr-1 inline h-4 w-4 text-green-500" />
                  {t("pickup_label")}
                </legend>
                <div
                  id="pickup-stops-container"
                  className="grid grid-cols-1 gap-3 md:grid-cols-2"
                >
                  {trip.available_hotel_pickup && (
                    <label
                      className={`stop-card hotel-pickup-badge flex items-start gap-3 rounded-lg p-4${isHotelPickup ? " selected" : ""}`}
                    >
                      <input
                        type="radio"
                        name="pickup_stop_id"
                        value="hotel_pickup"
                        checked={isHotelPickup}
                        onChange={() => {
                          setPickupStopId("hotel_pickup");
                          clearFieldError("pickup-stops-container");
                        }}
                        className="sr-only stop-input"
                      />
                      <span className="stop-radio" aria-hidden="true" />
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold text-ink">
                          {t("pickup_at_hotel")}
                        </span>
                        <span className="mt-1 flex items-center gap-1 text-xs text-amber-800">
                          {t("hotel_pickup_hanoi_only")}
                        </span>
                      </span>
                    </label>
                  )}
                  <BookingStopSection
                    stops={pickupStops}
                    dataType="pickup"
                    selectedId={isHotelPickup ? "" : pickupStopId}
                    searchQuery={stopSearch}
                    onSelect={(id) => {
                      setPickupStopId(id);
                      clearFieldError("pickup-stops-container");
                    }}
                  />
                </div>
              </fieldset>

              {isHotelPickup && (
                <div id="hotel-pickup-address-wrapper">
                  <label
                    htmlFor="hotel_pickup_address"
                    className="mb-2 block text-sm font-semibold text-ink"
                  >
                    {t("hotel_address_label")}
                  </label>
                  <input
                    id="hotel_pickup_address"
                    type="text"
                    value={hotelAddress}
                    onChange={(e) => {
                      setHotelAddress(e.target.value);
                      clearFieldError("hotel_pickup_address");
                    }}
                    placeholder={t("hotel_address_placeholder")}
                    className="ksb-form-control w-full px-3 py-3 text-base"
                  />
                </div>
              )}

              <fieldset>
                <legend className="mb-3 block text-sm font-semibold text-ink">
                  <MapPin className="mr-1 inline h-4 w-4 text-dropoff" />
                  {t("dropoff_label")}
                </legend>
                <div
                  id="dropoff-stops-container"
                  className="grid grid-cols-1 gap-3 md:grid-cols-2"
                >
                  <BookingStopSection
                    stops={dropoffStops}
                    dataType="dropoff"
                    selectedId={dropoffStopId}
                    searchQuery={stopSearch}
                    onSelect={(id) => {
                      setDropoffStopId(id);
                      clearFieldError("dropoff-stops-container");
                    }}
                  />
                </div>
                {isHanoi(trip.end_province_name) && dropoffStops.length > 0 && (
                  <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                    {t("hanoi_dropoff_note", {
                      places: dropoffStops.map((s) => s.name).join(", "),
                    })}
                  </p>
                )}
              </fieldset>
            </section>

            <section className="booking-panel space-y-5 p-5 md:p-6">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-sm text-white">
                  3
                </span>
                {t("passenger_info_title")}
              </h2>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div>
                  <label
                    htmlFor="customer_name"
                    className="mb-2 block text-sm font-semibold text-ink"
                  >
                    {t("name_label")}
                  </label>
                  <input
                    id="customer_name"
                    type="text"
                    value={customerName}
                    onChange={(e) => {
                      setCustomerName(e.target.value);
                      clearFieldError("customer_name");
                    }}
                    placeholder={t("name_placeholder")}
                    className="ksb-form-control w-full px-3 py-3 text-base"
                    required
                  />
                </div>
                <div>
                  <label
                    htmlFor="phone-input-wrapper"
                    className="mb-2 block text-sm font-semibold text-ink"
                  >
                    {tContact("whatsapp_label")}
                    {requireEmail && (
                      <span className="ml-1 font-normal text-muted">
                        {tContact("optional")}
                      </span>
                    )}
                  </label>
                  <PhoneCountryInput
                    id="phone-input-wrapper"
                    placeholder={t("phone_placeholder")}
                    onChange={(value) => {
                      setCustomerPhone(value);
                      clearFieldError("phone-input-wrapper");
                    }}
                  />
                </div>
                <div>
                  <label
                    htmlFor="customer_email"
                    className="mb-2 block text-sm font-semibold text-ink"
                  >
                    {t("email_label")}
                    {!requireEmail && (
                      <span className="ml-1 font-normal text-muted">
                        {tContact("optional")}
                      </span>
                    )}
                  </label>
                  <input
                    id="customer_email"
                    type="email"
                    value={customerEmail}
                    onChange={(e) => {
                      setCustomerEmail(e.target.value);
                      clearFieldError("customer_email");
                    }}
                    placeholder={t("email_placeholder")}
                    className="ksb-form-control w-full px-3 py-3 text-base"
                    required={requireEmail}
                  />
                  <p className="mt-1 text-xs text-muted">
                    {requireEmail ? tContact("hint_online") : tContact("hint_cash")}
                  </p>
                </div>
                <div>
                  <label
                    htmlFor="notes"
                    className="mb-2 block text-sm font-semibold text-ink"
                  >
                    {t("notes_label")}
                  </label>
                  <textarea
                    id="notes"
                    rows={1}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={t("notes_placeholder")}
                    className="ksb-form-control w-full px-3 py-3 text-base"
                  />
                </div>
              </div>

              <div>
                <h3 className="mb-3 text-sm font-semibold text-ink">
                  {t("payment_method_title")}
                </h3>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {[
                    onlinePaymentEnabled
                      ? {
                          key: "online_banking",
                          label: t("payment_online_label"),
                          description: t("payment_online_desc"),
                          note: t("payment_online_domestic_note"),
                        }
                      : null,
                    {
                      key: "cash_on_pickup",
                      label: t("payment_cash_label"),
                      description: t("payment_cash_desc"),
                    },
                  ]
                    .filter(Boolean)
                    .map((method) => {
                    const selected = paymentMethod === method.key;
                    return (
                      <label
                        key={method.key}
                        className={`payment-method-label block rounded-lg border border-line-strong p-4${selected ? " selected" : ""}`}
                      >
                        <input
                          type="radio"
                          name="payment_method"
                          value={method.key}
                          checked={selected}
                          onChange={() => setPaymentMethod(method.key)}
                          className="sr-only payment-method-input"
                        />
                        <span className="flex items-start gap-3">
                          <span className="radio-icon mt-0.5 flex h-5 w-5 items-center justify-center rounded-lg border-2 border-line-strong">
                            <span
                              className={`${selected ? "block" : "hidden"} h-2.5 w-2.5 rounded-lg bg-brand-600`}
                            />
                          </span>
                          <span className="flex-1">
                            <span className="block text-sm font-semibold text-ink">
                              {method.label}
                            </span>
                            <span className="mt-0.5 block text-xs text-muted">
                              {method.description}
                            </span>
                            {method.note && (
                              <span className="mt-2 block text-xs font-medium text-amber-800">
                                {method.note}
                              </span>
                            )}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </section>

            <section className="booking-panel space-y-4 p-5 md:p-6">
              <div className="grid grid-cols-3 gap-3 text-center">
                {[t("trust_secure"), t("trust_support"), t("trust_instant")].map(
                  (label) => (
                    <div
                      key={label}
                      className="flex flex-col items-center gap-1.5 rounded-lg bg-panel p-3"
                    >
                      <CheckCircle2
                        className="h-5 w-5 text-brand-600"
                        aria-hidden="true"
                      />
                      <span className="text-[11px] font-medium text-muted">
                        {label}
                      </span>
                    </div>
                  ),
                )}
              </div>

              <label
                htmlFor="confirm_info"
                className="flex cursor-pointer items-start gap-3 rounded-lg border border-line-strong p-4 transition hover:border-brand-600 hover:bg-brand-50/40"
              >
                <input
                  id="confirm_info"
                  type="checkbox"
                  checked={confirmInfo}
                  onChange={(e) => setConfirmInfo(e.target.checked)}
                  className="mt-0.5 h-5 w-5 shrink-0 rounded border-line-strong text-brand-600 focus:ring-brand-500"
                />
                <span className="text-sm text-ink">{t("confirm_info_label")}</span>
              </label>

              <p
                className="text-xs text-muted"
                dangerouslySetInnerHTML={{ __html: termsHtml }}
              />

              <button
                type="submit"
                disabled={submitting || availableSeats <= 0}
                className="ksb-btn-primary hidden w-full px-6 py-3.5 text-sm disabled:cursor-not-allowed disabled:opacity-60 xl:inline-flex xl:w-auto"
              >
                <span>
                  {priceChanged ? tPrice("confirm_new_price") : t("submit_button")}
                </span>
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </section>
          </form>
        }
        summary={
            <>
              <div className="booking-sidebar-card space-y-4 p-5 md:p-6">
                <h2 className="font-display text-lg font-bold text-ink">
                  {t("summary_title")}
                </h2>
                <div className="space-y-3 text-sm">
                  <div className="flex items-start gap-2">
                    <div className="min-w-0">
                      <span className="text-xs text-muted">{t("pickup_label")}</span>
                      <p className="font-medium text-ink">{pickupLabel}</p>
                    </div>
                  </div>
                  <div className="ksb-route-timeline mx-3" />
                  <div className="flex items-start gap-2">
                    <div className="min-w-0">
                      <span className="text-xs text-muted">{t("dropoff_label")}</span>
                      <p className="font-medium text-ink">{dropoffLabel}</p>
                    </div>
                  </div>
                </div>
                <hr className="border-line" />
                <PriceSummary
                  {...breakdown}
                  quantity={quantity}
                  totalPrice={totalPrice}
                  locale={locale}
                />
              </div>
              <div className="booking-sidebar-card booking-sidebar-card--soft space-y-3 p-5 text-sm text-ink md:p-6">
                <h3 className="text-sm font-semibold text-ink">
                  {t("amenities_title")}
                </h3>
                <ul className="grid grid-cols-2 gap-x-3 gap-y-2">
                  {trip.bus_services?.length > 0 ? (
                    trip.bus_services.map((service) => (
                      <li
                        key={service}
                        className="flex items-center gap-2 text-xs text-muted"
                      >
                        {service}
                      </li>
                    ))
                  ) : (
                    <>
                      <li className="flex items-center gap-2 text-xs text-muted">
                        {t("amenity_ac")}
                      </li>
                      <li className="flex items-center gap-2 text-xs text-muted">
                        {t("amenity_blanket")}
                      </li>
                      <li className="flex items-center gap-2 text-xs text-muted">
                        {t("amenity_water")}
                      </li>
                      <li className="flex items-center gap-2 text-xs text-muted">
                        {t("amenity_wifi")}
                      </li>
                    </>
                  )}
                </ul>
              </div>
              <div className="booking-sidebar-card space-y-3 p-5 md:p-6">
                <h3 className="text-sm font-semibold text-ink">
                  {t("support_title")}
                </h3>
                <div className="space-y-2">
                  {getContactNumbers(webProfile).map((contact) => (
                    <ContactNumberLink
                      key={contact.key}
                      contact={contact}
                      className="flex items-center gap-2 rounded-lg bg-panel p-2.5 text-sm text-ink transition hover:bg-brand-50"
                      iconClassName="text-brand-700"
                    />
                  ))}
                  {webProfile?.zalo_url && (
                    <a
                      href={webProfile.zalo_url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2 rounded-lg bg-panel p-2.5 text-sm transition hover:bg-brand-50"
                    >
                      <span className="font-medium text-ink">Zalo</span>
                    </a>
                  )}
                </div>
              </div>
            </>
          }
        />
      </section>

      <BookingActionBar
        totalDisplay={formatMoney(totalPrice, locale)}
        totalLabel={t("mobile_total_label")}
        viewDetailsLabel={t("view_price_details")}
        submitLabel={priceChanged ? tPrice("confirm_new_price") : t("submit_button")}
        formId="booking-form"
        onOpenDetails={() => setPriceSheetOpen(true)}
        disabled={availableSeats <= 0}
        submitting={submitting}
      />

      <BookingDetailSheet
        open={priceSheetOpen}
        onClose={() => setPriceSheetOpen(false)}
        title={t("price_details_title")}
        closeLabel={t("hide_price_details")}
      >
        <div className="mb-3 space-y-2 rounded-lg bg-panel p-3 text-sm">
          <div>
            <span className="text-xs text-muted">{t("pickup_label")}</span>
            <p className="font-medium text-ink">{pickupLabel}</p>
          </div>
          <div>
            <span className="text-xs text-muted">{t("dropoff_label")}</span>
            <p className="font-medium text-ink">{dropoffLabel}</p>
          </div>
        </div>
        <PriceSummary
          {...breakdown}
          quantity={quantity}
          totalPrice={totalPrice}
          locale={locale}
        />
      </BookingDetailSheet>
    </>
  );
}
