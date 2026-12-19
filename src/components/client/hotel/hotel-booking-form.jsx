"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { BookingActionBar } from "@/components/client/booking/booking-action-bar";
import { BookingDetailSheet } from "@/components/client/booking/booking-detail-sheet";
import { BookingLayout } from "@/components/client/booking/booking-layout";
import { BookingSummaryCard } from "@/components/client/booking/booking-summary-card";
import { ClientDateRangePicker } from "@/components/client/forms/date-picker";
import { NumberStepper } from "@/components/client/forms/number-stepper";
import { Field } from "@/components/client/forms/field";
import { TextInput } from "@/components/client/forms/text-input";
import { SelectInput } from "@/components/client/forms/select-input";
import { TextareaInput } from "@/components/client/forms/textarea";
import { PhoneCountryInput } from "@/components/client/forms/phone-country-input";
import {
  contactErrorFromApi,
  validateContact,
} from "@/components/client/forms/contact-validation";
import { ApiError } from "@/services/api-base";
import { createHotelBooking } from "@/services/hotel-api";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";
import { formatMoney, todayIso } from "@/utils/client-format";

function nightsBetween(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 0;
  const a = new Date(`${checkIn}T00:00:00`);
  const b = new Date(`${checkOut}T00:00:00`);
  const diff = Math.round((b - a) / 86400000);
  return diff > 0 ? diff : 0;
}

export function HotelBookingForm({
  hotel,
  locale,
  initialRoomId,
  initialCheckIn,
  initialCheckOut,
}) {
  const t = useTranslations("client.hotels.booking");
  const tContact = useTranslations("client.contact_check");
  const router = useRouter();
  const rooms = hotel.rooms || [];
  const [roomId, setRoomId] = useState(
    initialRoomId && rooms.some((r) => r.id === Number(initialRoomId))
      ? Number(initialRoomId)
      : rooms[0]?.id || ""
  );
  const [checkIn, setCheckIn] = useState(initialCheckIn || "");
  const [checkOut, setCheckOut] = useState(initialCheckOut || "");
  const [roomsCount, setRoomsCount] = useState(1);
  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(0);
  const [breakfastCount, setBreakfastCount] = useState(0);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash_at_property");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [detailSheetOpen, setDetailSheetOpen] = useState(false);

  const room = useMemo(
    () => rooms.find((r) => r.id === Number(roomId)) || null,
    [rooms, roomId]
  );
  const nights = nightsBetween(checkIn, checkOut);
  const maxRooms = room?.available_rooms || 10;
  const maxBreakfast = roomsCount * 4;

  // Switching to a smaller room type (or fewer rooms) shrinks these ceilings;
  // clamp so a previously valid count cannot be submitted over the new limit.
  useEffect(() => {
    setRoomsCount((prev) => Math.min(prev, maxRooms));
  }, [maxRooms]);

  useEffect(() => {
    setBreakfastCount((prev) => Math.min(prev, maxBreakfast));
  }, [maxBreakfast]);

  const total = room
    ? room.sale_price * nights * roomsCount +
      room.breakfast_price * breakfastCount * nights
    : 0;

  const requireEmail = paymentMethod === "bank_transfer";

  function validate() {
    const nextErrors = {};
    if (!room) {
      nextErrors.room = t("errors.generic");
    }
    if (!checkIn || !checkOut || nights < 1) {
      nextErrors.dates = t("errors.dates");
    }
    if (!customerName.trim()) {
      nextErrors.name = t("errors.name_required");
    }
    const contactError = validateContact({
      email: customerEmail,
      phone: customerPhone,
      requireEmail,
    });
    if (contactError) {
      nextErrors[contactError.field] = tContact(contactError.code);
    }
    if (roomsCount < 1) {
      nextErrors.roomsCount = t("errors.rooms_min");
    }
    if (adults < 1) {
      nextErrors.adults = t("errors.adults_min");
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function onSubmit(event) {
    event.preventDefault();
    setFormError("");
    if (!validate()) {
      return;
    }
    setSubmitting(true);
    try {
      const result = await createHotelBooking({
        room_id: room.id,
        check_in: checkIn,
        check_out: checkOut,
        rooms_count: Number(roomsCount),
        adults: Number(adults),
        children: Number(children),
        breakfast_count: Number(breakfastCount),
        customer_name: customerName.trim(),
        customer_email: customerEmail.trim() || null,
        customer_phone: customerPhone || null,
        payment_method: paymentMethod,
        total_price: total,
        notes: notes.trim() || null,
      });
      if (result?.success_url) {
        window.location.assign(result.success_url);
        return;
      }
      router.push(localePath(locale, CLIENT_ROUTES.hotels));
    } catch (err) {
      const contactError = contactErrorFromApi(err);
      if (contactError) {
        const message = tContact(contactError.code);
        setErrors((prev) => ({ ...prev, [contactError.field]: message }));
        setFormError(message);
        return;
      }
      const detail =
        err instanceof ApiError
          ? err.body?.detail || t("errors.generic")
          : t("errors.generic");
      setFormError(typeof detail === "string" ? detail : t("errors.generic"));
    } finally {
      setSubmitting(false);
    }
  }

  if (!rooms.length) {
    return <p className="text-muted">{t("no_rooms")}</p>;
  }

  const summaryContent = (
    <div className="space-y-4">
      <div className="space-y-1">
        <h2 className="font-display text-lg font-bold text-ink">{hotel.name}</h2>
        <p className="text-sm font-semibold text-brand-600">{room?.name}</p>
      </div>
      <dl className="space-y-2 border-t border-line pt-3 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="text-muted">{t("nights")}</dt>
          <dd className="font-semibold text-ink">{nights || "—"}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted">{t("rooms_count")}</dt>
          <dd className="font-semibold text-ink">{roomsCount}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted">{t("unit_price")}</dt>
          <dd className="font-semibold text-ink">
            {room ? formatMoney(room.sale_price, locale) : "—"}
          </dd>
        </div>
        {breakfastCount > 0 && room?.breakfast_price > 0 && (
          <div className="flex justify-between gap-3">
            <dt className="text-muted">{t("breakfast")}</dt>
            <dd className="font-semibold text-ink">
              {formatMoney(room.breakfast_price * breakfastCount * nights, locale)}
            </dd>
          </div>
        )}
        <div className="flex justify-between gap-3 border-t border-line pt-2">
          <dt className="font-bold text-ink">{t("total")}</dt>
          <dd className="ksb-price text-xl font-extrabold text-brand-600">
            {formatMoney(total, locale)}
          </dd>
        </div>
      </dl>
      <Link
        href={`${localePath(locale, CLIENT_ROUTES.hotels)}/${hotel.slug}`}
        className="inline-flex text-sm font-semibold text-brand-700 hover:underline"
      >
        {t("back_to_hotel")}
      </Link>
    </div>
  );

  return (
    <>
      <BookingLayout
        main={
          <form
            id="hotel-booking-form"
            onSubmit={onSubmit}
            noValidate
            className="space-y-6 rounded-panel border border-line bg-surface p-5 md:p-6"
          >
            <Field label={t("room")} htmlFor="hotel_room_id" error={errors.room} required>
              <SelectInput
                id="hotel_room_id"
                value={roomId}
                onChange={(e) => {
                  setRoomId(Number(e.target.value));
                  setErrors((prev) => ({ ...prev, room: undefined }));
                }}
                error={errors.room}
                required
              >
                {rooms.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} — {formatMoney(item.sale_price, locale)}/{t("night")}
                  </option>
                ))}
              </SelectInput>
            </Field>

            <Field
              label={`${t("check_in")} — ${t("check_out")}`}
              error={errors.dates}
              required
            >
              <ClientDateRangePicker
                from={checkIn}
                to={checkOut}
                onChange={({ from, to }) => {
                  setCheckIn(from);
                  setCheckOut(to);
                  setErrors((prev) => ({ ...prev, dates: undefined }));
                }}
                min={todayIso()}
                locale={locale}
                nightsLabel={nights > 0 ? `${nights} ${t("night")}` : ""}
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Field error={errors.roomsCount}>
                <NumberStepper
                  label={t("rooms_count")}
                  value={roomsCount}
                  onChange={(val) => {
                    setRoomsCount(val);
                    setErrors((prev) => ({ ...prev, roomsCount: undefined }));
                  }}
                  min={1}
                  max={maxRooms}
                />
              </Field>
              <Field error={errors.adults}>
                <NumberStepper
                  label={t("adults")}
                  value={adults}
                  onChange={(val) => {
                    setAdults(val);
                    setErrors((prev) => ({ ...prev, adults: undefined }));
                  }}
                  min={1}
                  max={20}
                />
              </Field>
              <NumberStepper
                label={t("children")}
                value={children}
                onChange={setChildren}
                min={0}
                max={20}
              />
              <NumberStepper
                label={t("breakfast")}
                value={breakfastCount}
                onChange={setBreakfastCount}
                min={0}
                max={maxBreakfast}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label={t("name")}
                htmlFor="customer_name"
                error={errors.name}
                required
                className="sm:col-span-2"
              >
                <TextInput
                  id="customer_name"
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    setErrors((prev) => ({ ...prev, name: undefined }));
                  }}
                  error={errors.name}
                  required
                />
              </Field>
              <Field
                label={requireEmail ? t("email") : `${t("email")} ${tContact("optional")}`}
                htmlFor="customer_email"
                error={errors.email}
                hint={requireEmail ? tContact("hint_online") : tContact("hint_cash")}
                required={requireEmail}
              >
                <TextInput
                  id="customer_email"
                  type="email"
                  value={customerEmail}
                  onChange={(e) => {
                    setCustomerEmail(e.target.value);
                    setErrors((prev) => ({ ...prev, email: undefined }));
                  }}
                  error={errors.email}
                  required={requireEmail}
                />
              </Field>
              <Field
                label={tContact("whatsapp_label")}
                htmlFor="customer_phone"
                error={errors.phone}
              >
                <PhoneCountryInput
                  id="customer_phone"
                  hasError={Boolean(errors.phone)}
                  onChange={(value) => {
                    setCustomerPhone(value);
                    setErrors((prev) => ({ ...prev, phone: undefined }));
                  }}
                />
              </Field>
            </div>

            <Field label={t("payment")} htmlFor="payment_method" hint={t("payment_note")}>
              <SelectInput
                id="payment_method"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                <option value="cash_at_property">{t("pay_cash")}</option>
                <option value="bank_transfer">{t("pay_bank")}</option>
              </SelectInput>
            </Field>

            <Field label={t("notes")} htmlFor="booking_notes">
              <TextareaInput
                id="booking_notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </Field>

            {formError ? (
              <p className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm font-medium text-rose-600" role="alert">
                {formError}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="ksb-btn-primary hidden w-full disabled:opacity-60 xl:block"
            >
              {submitting ? t("submitting") : t("submit")}
            </button>
          </form>
        }
        summary={<BookingSummaryCard>{summaryContent}</BookingSummaryCard>}
      />

      <BookingActionBar
        totalDisplay={formatMoney(total, locale)}
        totalLabel={t("total")}
        viewDetailsLabel={t("nights") + ": " + (nights || 0)}
        submitLabel={t("submit")}
        formId="hotel-booking-form"
        onOpenDetails={() => setDetailSheetOpen(true)}
        disabled={submitting}
        submitting={submitting}
      />

      <BookingDetailSheet
        open={detailSheetOpen}
        onClose={() => setDetailSheetOpen(false)}
        title={t("title")}
      >
        {summaryContent}
      </BookingDetailSheet>
    </>
  );
}
