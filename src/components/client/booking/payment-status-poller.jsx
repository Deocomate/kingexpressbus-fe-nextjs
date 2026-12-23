"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { getPaymentStatus } from "@/services/booking-api";
import {
  FeedbackError,
  FeedbackLoading,
} from "@/components/client/ui/feedback-state";

/** Standalone panel used by /dat-ve/trang-thai-thanh-toan/{code}. */
export function PaymentStatusPoller({ code }) {
  const t = useTranslations("client.booking");
  const [status, setStatus] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let timer;
    async function poll() {
      try {
        const result = await getPaymentStatus(code);
        if (cancelled) return;
        setStatus(result);
        if (result.payment_status !== "paid") {
          timer = setTimeout(poll, 3000);
        }
      } catch {
        if (!cancelled) setError(true);
      }
    }
    poll();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [code]);

  if (error) {
    return (
      <FeedbackError
        title={t("store.system_error")}
        description={t("common.updating")}
      />
    );
  }
  if (!status || !status.found) {
    return <FeedbackLoading label={t("common.updating")} />;
  }

  const paid = status.payment_status === "paid";
  return (
    <div className="border-t-2 border-ink pt-6">
      <p className="text-muted">{t("success.booking_code_label")}</p>
      <p className="ksb-time break-all text-4xl">{status.booking_code}</p>
      <p
        className={`mt-4 text-lg font-semibold ${paid ? "text-success" : "text-ink"}`}
        role="status"
        aria-live="polite"
      >
        {paid ? t("success.paid") : t("success.unpaid")}
      </p>
      {!paid ? (
        <p className="text-muted">{t("common.updating")}</p>
      ) : null}
    </div>
  );
}

const PaidContext = createContext(null);

export function BookingPaymentStatusProvider({
  code,
  initialPaid,
  pollingEnabled,
  children,
}) {
  const [paid, setPaid] = useState(initialPaid);
  useEffect(() => {
    if (paid || !pollingEnabled) return;
    let cancelled = false;
    let attempts = 0;
    let timer;
    async function poll() {
      attempts += 1;
      try {
        const result = await getPaymentStatus(code);
        if (!cancelled && result.payment_status === "paid") {
          setPaid(true);
          return;
        }
      } catch {
        // Keep polling briefly; IPN may arrive after redirect.
      }
      if (!cancelled && attempts < 20) timer = setTimeout(poll, 3000);
    }
    timer = setTimeout(poll, 1500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [code, paid, pollingEnabled]);
  return <PaidContext.Provider value={paid}>{children}</PaidContext.Provider>;
}

function usePaid(fallback) {
  const ctx = useContext(PaidContext);
  return ctx ?? fallback;
}

export function PaymentStatusBadge({ initialPaid }) {
  const t = useTranslations("client.booking.success");
  const paid = usePaid(initialPaid);
  return (
    <span
      data-payment-status-badge
      className={`font-semibold ${paid ? "text-success" : "text-ink"}`}
    >
      {paid ? t("paid") : t("unpaid")}
    </span>
  );
}

export function PaymentHeroBanner({ initialPaid, isOnlineBanking, verifying }) {
  const t = useTranslations("client.booking.success");
  const paid = usePaid(initialPaid);
  if (paid) {
    return (
      <p id="online-payment-success-message" className="ksb-note mb-8 text-lg">
        {t("online_payment_success_message")}
      </p>
    );
  }
  if (!isOnlineBanking) return null;
  return (
    <p id="online-payment-pending-message" className="ksb-note mb-8 text-lg">
      {verifying
        ? t("online_payment_verifying_message")
        : t("online_payment_pending_message")}
    </p>
  );
}

/** How to pay without a Vietnamese bank account, until the booking is paid. */
export function PaymentSidebarNote({ initialPaid }) {
  const t = useTranslations("client.booking.success");
  if (usePaid(initialPaid)) return null;
  return (
    <p id="online-payment-note" className="mt-4 text-muted">
      {t("online_payment_domestic_note")}
    </p>
  );
}
