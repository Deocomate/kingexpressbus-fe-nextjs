"use client";
import { use, useEffect, useState } from "react";
import Link from "next/link";
import { ForeignPaymentOptions } from "@/components/client/booking/foreign-payment-options";
import { ApiError } from "@/services/api-base";
import {
  getPaymentStatus,
  getSepayCheckout,
  getSepayReturn,
} from "@/services/booking-api";
import { localePath, CLIENT_ROUTES } from "@/services/client-routes";
import { formatMoney } from "@/utils/client-format";
import messagesVi from "@/messages/vi.json";

const t = messagesVi.client.booking.sepay;
const POLL_MS = 4000;

const ERROR_MESSAGES = {
  "Booking not found": t.booking_not_found,
  "Booking cancelled": t.booking_cancelled,
  "Payment expired": t.payment_expired,
  "Booking not confirmed": t.booking_not_confirmed,
  "Bank transfer payment is not configured": t.not_configured,
  "Booking payment method must be online_banking": t.invalid_payment_method,
};

function errorMessage(err) {
  const detail =
    err instanceof ApiError && err.body && typeof err.body === "object"
      ? err.body.detail
      : null;
  return ERROR_MESSAGES[detail] ?? t.payment_failed;
}

// Bank transfer via SePay (my.sepay.vn): show VietQR + bank details, then poll
// the booking until SePay's webhook marks it paid. Runs in the customer's
// browser (not SSR) so the API rate-limits each customer by their own IP.
export default function SepayPaymentPage({ params }) {
  const { code } = use(params);
  const [state, setState] = useState({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    getSepayCheckout(code)
      .then((result) => {
        if (cancelled) return;
        if ("already_paid" in result) {
          window.location.replace(result.success_url);
          return;
        }
        setState({ status: "ready", info: result });
      })
      .catch((err) => {
        if (!cancelled) setState({ status: "error", message: errorMessage(err) });
      });
    return () => {
      cancelled = true;
    };
  }, [code]);

  // Keyed on having payment info (not on status) so flipping to "paid" does
  // not cancel the in-flight redirect.
  const hasInfo = Boolean(state.info);
  useEffect(() => {
    if (!hasInfo) return undefined;
    let cancelled = false;
    let timer;
    async function poll() {
      try {
        const result = await getPaymentStatus(code);
        if (cancelled) return;
        if (result.status === "cancelled") {
          setState({
            status: "error",
            message: result.payment_expired
              ? t.payment_expired
              : t.booking_cancelled,
          });
          return;
        }
        if (result.payment_status === "paid") {
          setState((prev) => ({ ...prev, status: "paid" }));
          const { success_url: successUrl } = await getSepayReturn(code);
          if (!cancelled && successUrl) {
            window.location.replace(successUrl);
            return;
          }
        }
      } catch {
        // Transient network/rate-limit errors: keep polling.
      }
      if (!cancelled) timer = setTimeout(poll, POLL_MS);
    }
    timer = setTimeout(poll, POLL_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [hasInfo, code]);

  if (state.status === "error") {
    return (
      <Shell>
        <div className="w-full max-w-md">
          <h1 className="ksb-heading-lg">
            {state.message}
          </h1>
          <p className="mt-3 text-muted">
            {t.booking_code_label}:{" "}
            <span className="font-semibold text-ink">{code}</span>
          </p>
          <StatusLink code={code} />
        </div>
      </Shell>
    );
  }

  if (state.status === "loading") {
    return (
      <Shell>
        <div className="w-full max-w-md">
          <Spinner label={t.loading} />
          <p className="mt-4 text-muted">{t.loading}</p>
        </div>
      </Shell>
    );
  }

  const { info } = state;
  const paid = state.status === "paid";
  return (
    <Shell>
      <div className="w-full max-w-[30rem]">
        <h1 className="ksb-heading-lg">
          {t.heading}
        </h1>
        <p className="mt-2">
          {t.instructions}
        </p>
        <ForeignPaymentOptions code={info.booking_code} />

        <div className="mt-5 flex justify-center">
          {/* External VietQR image from SePay; next/image would need a remote pattern. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={info.qr_url}
            alt={`VietQR ${info.transfer_content}`}
            width={280}
            height={280}
            className="h-auto w-[280px] max-w-full bg-white"
          />
        </div>

        <dl className="mt-5 divide-y divide-line border-y border-line">
          <Row label={t.bank_label} value={info.bank_name} />
          <Row label={t.account_label} value={info.account_number} copy />
          {info.account_name ? (
            <Row label={t.account_name_label} value={info.account_name} />
          ) : null}
          <Row
            label={t.amount_label}
            value={formatMoney(info.amount, "vi")}
            copyValue={String(info.amount)}
            emphasis
          />
          <Row label={t.content_label} value={info.transfer_content} copy emphasis />
        </dl>
        <p className="ksb-note mt-4">{t.exact_note}</p>

        {!paid && info.expires_at ? (
          <Countdown
            expiresAt={info.expires_at}
            onExpired={() =>
              setState({ status: "error", message: t.payment_expired })
            }
          />
        ) : null}

        <div
          className={`mt-5 flex items-center gap-3 text-lg font-semibold ${paid ? "text-success" : "text-ink"}`}
          role="status"
          aria-live="polite"
        >
          {paid ? null : <Spinner small label={t.waiting} />}
          <span>{paid ? t.paid : t.waiting}</span>
        </div>
        <StatusLink code={code} subtle />
      </div>
    </Shell>
  );
}

// Time left until the server cancels the unpaid booking (expires_at is UTC).
function Countdown({ expiresAt, onExpired }) {
  const deadline = new Date(expiresAt).getTime();
  const [now, setNow] = useState(() => Date.now());
  const left = Math.max(0, deadline - now);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (left === 0) onExpired();
  }, [left, onExpired]);

  const hours = Math.floor(left / 3600000);
  const minutes = String(Math.floor((left % 3600000) / 60000)).padStart(2, "0");
  const seconds = String(Math.floor((left % 60000) / 1000)).padStart(2, "0");
  const urgent = left < 3 * 60 * 1000;
  return (
    <div
      className={`mt-6 flex items-center justify-between px-4 py-3 ${urgent ? "bg-dropoff text-white" : "bg-brand-500 text-ink"}`}
      role="timer"
      aria-live="off"
    >
      <span className="font-medium">{t.time_left}</span>
      <span className="ksb-time text-3xl leading-none">
        {hours ? `${hours}:` : ""}
        {minutes}:{seconds}
      </span>
    </div>
  );
}

function Shell({ children }) {
  return (
    <main className="flex min-h-[100dvh] items-center justify-center px-4 py-10">
      {children}
    </main>
  );
}

function Spinner({ label, small }) {
  const size = small ? "h-5 w-5 border-2" : "h-10 w-10 border-4";
  return (
    <span
      className={`${size} inline-block animate-spin rounded-full border-brand-100 border-t-brand-600`}
      role="img"
      aria-label={label}
    />
  );
}

function StatusLink({ code, subtle }) {
  return (
    <div className="mt-6">
      <Link
        href={`${localePath("vi", CLIENT_ROUTES.paymentStatus)}/${code}`}
        className={subtle ? "ksb-link" : "ksb-btn-primary"}
      >
        {t.view_status}
      </Link>
    </div>
  );
}

function Row({ label, value, copy, copyValue, emphasis }) {
  const [copied, setCopied] = useState(false);
  const canCopy = copy || copyValue !== undefined;
  async function onCopy() {
    try {
      await navigator.clipboard.writeText(copyValue ?? value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard blocked: the value stays visible for manual copy.
    }
  }
  return (
    <div className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd className="flex min-w-0 items-center justify-between gap-2 sm:justify-end sm:text-right">
        <span
          className={`break-all ${emphasis ? "text-lg font-bold" : "font-semibold"}`}
        >
          {value}
        </span>
        {canCopy ? (
          <button
            type="button"
            onClick={onCopy}
            className="ksb-link min-h-[36px] shrink-0"
          >
            {copied ? t.copied : t.copy}
          </button>
        ) : null}
      </dd>
    </div>
  );
}
