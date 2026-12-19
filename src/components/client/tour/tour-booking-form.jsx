"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { BookingActionBar } from "@/components/client/booking/booking-action-bar";
import { BookingDetailSheet } from "@/components/client/booking/booking-detail-sheet";
import { BookingLayout } from "@/components/client/booking/booking-layout";
import { BookingSummaryCard } from "@/components/client/booking/booking-summary-card";
import { ClientDatePicker } from "@/components/client/forms/date-picker";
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
import { createTourBooking } from "@/services/tour-api";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";
import { formatMoney, todayIso } from "@/utils/client-format";

export function TourBookingForm({ tour, locale }) {
  const t = useTranslations("client.tours.booking");
  const tContact = useTranslations("client.contact_check");
  const router = useRouter();
  const [tourDate, setTourDate] = useState("");
  const [guests, setGuests] = useState(1);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash_at_property");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [detailSheetOpen, setDetailSheetOpen] = useState(false);

  const total = useMemo(
    () => Number(tour.base_price || 0) * Number(guests || 0),
    [tour.base_price, guests]
  );

  const requireEmail = paymentMethod === "bank_transfer";

  function validate() {
    const nextErrors = {};
    if (!tourDate) {
      nextErrors.date = t("errors.date_required");
    }
    if (guests < 1) {
      nextErrors.guests = t("errors.guests_min");
    } else if (tour.max_guests && guests > tour.max_guests) {
      nextErrors.guests = t("errors.guests_max");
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
      const result = await createTourBooking({
        tour_id: tour.id,
        tour_date: tourDate,
        guests: Number(guests),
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
      router.push(localePath(locale, CLIENT_ROUTES.tours));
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

  const summaryContent = (
    <div className="space-y-4">
      <div className="space-y-1">
        <h2 className="font-display text-lg font-bold text-ink">{tour.name}</h2>
        <p className="text-sm text-muted">{tour.duration_label}</p>
      </div>
      <dl className="space-y-2 border-t border-line pt-3 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="text-muted">{t("guests")}</dt>
          <dd className="font-semibold text-ink">{guests}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted">{t("unit_price")}</dt>
          <dd className="font-semibold text-ink">
            {formatMoney(tour.base_price || 0, locale)}
          </dd>
        </div>
        <div className="flex justify-between gap-3 border-t border-line pt-2">
          <dt className="font-bold text-ink">{t("total")}</dt>
          <dd className="ksb-price text-xl font-extrabold text-brand-600">
            {formatMoney(total, locale)}
          </dd>
        </div>
      </dl>
      <Link
        href={`${localePath(locale, CLIENT_ROUTES.tours)}/${tour.slug}`}
        className="inline-flex text-sm font-semibold text-brand-700 hover:underline"
      >
        {t("back_to_tour")}
      </Link>
    </div>
  );

  return (
    <>
      <BookingLayout
        main={
          <form
            id="tour-booking-form"
            onSubmit={onSubmit}
            noValidate
            className="space-y-6 rounded-panel border border-line bg-surface p-5 md:p-6"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t("date")} error={errors.date} required>
                <ClientDatePicker
                  value={tourDate}
                  onChange={(val) => {
                    setTourDate(val);
                    setErrors((prev) => ({ ...prev, date: undefined }));
                  }}
                  min={todayIso()}
                  locale={locale}
                />
              </Field>
              <Field error={errors.guests}>
                <NumberStepper
                  label={t("guests")}
                  value={guests}
                  onChange={(val) => {
                    setGuests(val);
                    setErrors((prev) => ({ ...prev, guests: undefined }));
                  }}
                  min={1}
                  max={tour.max_guests || 50}
                />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label={t("name")}
                htmlFor="tour_customer_name"
                error={errors.name}
                required
                className="sm:col-span-2"
              >
                <TextInput
                  id="tour_customer_name"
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
                htmlFor="tour_customer_email"
                error={errors.email}
                hint={requireEmail ? tContact("hint_online") : tContact("hint_cash")}
                required={requireEmail}
              >
                <TextInput
                  id="tour_customer_email"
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
                htmlFor="tour_customer_phone"
                error={errors.phone}
              >
                <PhoneCountryInput
                  id="tour_customer_phone"
                  hasError={Boolean(errors.phone)}
                  onChange={(value) => {
                    setCustomerPhone(value);
                    setErrors((prev) => ({ ...prev, phone: undefined }));
                  }}
                />
              </Field>
            </div>

            <Field label={t("payment")} htmlFor="tour_payment_method" hint={t("payment_note")}>
              <SelectInput
                id="tour_payment_method"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                <option value="cash_at_property">{t("pay_cash")}</option>
                <option value="bank_transfer">{t("pay_bank")}</option>
              </SelectInput>
            </Field>

            <Field label={t("notes")} htmlFor="tour_notes">
              <TextareaInput
                id="tour_notes"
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
        viewDetailsLabel={t("guests") + ": " + guests}
        submitLabel={t("submit")}
        formId="tour-booking-form"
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
