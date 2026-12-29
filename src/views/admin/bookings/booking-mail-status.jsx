"use client";

import { useQuery } from "@tanstack/react-query";
import { adminGetBookingEmails } from "@/services/admin-bookings";

const KIND_LABEL = {
  confirmation: "Email nhận đặt vé",
  approval: "Email xác nhận vé",
  payment_request: "Email yêu cầu chuyển khoản",
  payment_reminder: "Email nhắc thanh toán",
  payment_success: "Email đã thanh toán",
  payment_expired: "Email hủy vé quá hạn",
  cancellation: "Email hủy vé",
};

const CANCEL_KINDS = ["cancellation", "payment_expired"];

function time(value) {
  const date = new Date(value);
  const two = (n) => String(n).padStart(2, "0");
  return `${two(date.getHours())}:${two(date.getMinutes())} ${two(date.getDate())}/${two(date.getMonth() + 1)}`;
}

function statusText({ status, error, at }) {
  if (status === "sent") return `đã gửi ${time(at)}`;
  if (status === "failed") return `gửi lỗi ${time(at)}`;
  if (status === "skipped") return "chưa gửi (hệ thống chưa cấu hình email)";
  return error ? "gửi lỗi, đang chờ gửi lại" : "đang chờ gửi";
}

function Line({ label, text, note, bad }) {
  return (
    <div className="flex justify-between gap-4 border-b border-admin-border py-2 text-sm last:border-0">
      <span className="shrink-0 text-admin-muted">{label}</span>
      <div className={`text-right ${bad ? "text-red-600" : "text-admin-ink"}`}>
        {text}
        {note ? (
          <p className="break-all text-xs text-admin-muted">{note}</p>
        ) : null}
      </div>
    </div>
  );
}

/** Latest outcome of each kind of email sent for this booking. */
export function BookingMailStatus({ booking }) {
  const { data, isError } = useQuery({
    queryKey: ["admin-booking-emails", booking.id],
    queryFn: () => adminGetBookingEmails(booking.id),
    staleTime: 0,
    refetchInterval: (query) =>
      query.state.data?.some((e) => e.status === "pending") ? 5000 : false,
  });

  if (isError) {
    return <Line label="Email đã gửi" text="không tải được" bad />;
  }
  if (!data) return <Line label="Email đã gửi" text="đang tải…" />;

  // Newest first, so the first of each kind is the current one.
  const latest = data.filter(
    (entry, i) => data.findIndex((e) => e.kind === entry.kind) === i,
  );
  // Staff must see an answer for a cancelled booking even with no record.
  const missingCancel =
    booking.status === "cancelled" &&
    !latest.some((e) => CANCEL_KINDS.includes(e.kind));

  if (!latest.length && !booking.customer_email) {
    return <Line label="Email đã gửi" text="khách không có email" />;
  }

  return (
    <>
      {missingCancel ? (
        <Line
          label="Email hủy vé"
          text={
            booking.customer_email
              ? "chưa có ghi nhận gửi"
              : "khách không có email"
          }
        />
      ) : null}
      {latest.map((entry) => (
        <Line
          key={entry.kind}
          label={KIND_LABEL[entry.kind] ?? "Email"}
          text={statusText(entry)}
          bad={entry.status !== "sent" && (!!entry.error || entry.status !== "pending")}
          note={
            entry.recipient !== booking.customer_email
              ? `tới ${entry.recipient}`
              : null
          }
        />
      ))}
      {!latest.length && !missingCancel ? (
        <Line label="Email đã gửi" text="chưa có ghi nhận gửi" />
      ) : null}
    </>
  );
}
