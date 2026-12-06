"use client";
import { use, useEffect, useState } from "react";
import Link from "next/link";
import { getSepayReturn } from "@/services/booking-api";
import { localePath, CLIENT_ROUTES } from "@/services/client-routes";
import messagesVi from "@/messages/vi.json";

const t = messagesVi.client.booking.sepay;

// Backend already polls ~5x500ms for the IPN to land before returning
// (see GET /payments/sepay/return/{code}). Called from the customer's
// browser (not SSR) so rate limits apply per customer IP.
export default function SepaySuccessReturnPage({ params }) {
  const { code } = use(params);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getSepayReturn(code)
      .then((result) => {
        if (cancelled) return;
        // `sepay_returned=1` tells the success page the customer came back
        // from SePay, so it shows "still verifying" instead of "awaiting".
        const separator = result.success_url.includes("?") ? "&" : "?";
        window.location.replace(`${result.success_url}${separator}sepay_returned=1`);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [code]);

  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-page px-6 py-12 font-sans text-ink">
      <div className="ksb-panel-strong max-w-[420px] p-8 text-center">
        {failed ? (
          <>
            <h1 className="font-display text-xl font-extrabold text-dropoff">
              {t.payment_failed}
            </h1>
            <Link
              href={`${localePath("vi", CLIENT_ROUTES.paymentStatus)}/${code}`}
              className="ksb-btn-primary mt-6 inline-flex px-5 py-2.5 text-sm"
            >
              Xem trạng thái thanh toán
            </Link>
          </>
        ) : (
          <div
            className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-brand-100 border-t-brand-600"
            role="status"
            aria-label="Đang xác nhận thanh toán"
          />
        )}
      </div>
    </main>
  );
}
