"use client";

import { useState } from "react";
import {
  ArrowRight,
  BusFront,
  Check,
  ClipboardCopy,
  Copy,
  Eye,
  Mail,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import {
  adminCancelBooking,
  adminConfirmBooking,
  adminRestoreBooking,
  adminUntrashBooking,
} from "@/services/admin-bookings";
import { getErrorMessage } from "@/services/admin-api";
import { Button } from "@/components/ui/button";
import { useConfirmDialog } from "@/components/admin/confirm-dialog";
import { HoverPopover } from "@/components/admin/hover-popover";
import { shortBookingCode } from "@/utils/booking-code";
import { cn } from "@/utils/cn";
import { parseBookingNotes } from "@/utils/booking-notes";
import { PAID_VIA_LABELS } from "@/views/admin/bookings/booking-payment-dialog";

const STATUS_META = {
  pending: {
    label: "Chờ xác nhận",
    pill: "bg-admin-warn-soft text-admin-warn",
    dot: "bg-admin-warn",
  },
  confirmed: {
    label: "Đã xác nhận",
    pill: "bg-admin-primary-soft text-admin-primary",
    dot: "bg-admin-primary",
  },
  completed: {
    label: "Hoàn thành",
    pill: "bg-admin-success-soft text-admin-success",
    dot: "bg-admin-success",
  },
  cancelled: {
    label: "Đã hủy",
    pill: "bg-admin-danger-soft text-admin-danger",
    dot: "bg-admin-danger",
  },
};

function useCopy(text) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Không thể sao chép.");
    }
  }
  return { copied, copy };
}

/** Text that copies to the clipboard on click (e.g. phone numbers). */
export function CopyableText({ value }) {
  const { copied, copy } = useCopy(value ?? "");
  if (!value) return <span className="text-admin-muted-fg">—</span>;
  return (
    <button
      type="button"
      onClick={copy}
      title="Bấm để sao chép"
      className="group inline-flex items-center gap-1.5 whitespace-nowrap rounded-admin-sm px-1.5 py-0.5 text-left tabular-nums hover:bg-admin-surface-hover max-md:py-2"
    >
      {value}
      {copied ? (
        <Check className="size-3.5 text-admin-success" />
      ) : (
        <Copy className="size-3.5 text-admin-muted-fg opacity-0 transition-opacity group-hover:opacity-100 max-md:opacity-100" />
      )}
    </button>
  );
}

/** Short booking code; hover shows the full code with a copy button. */
export function BookingCodeCell({ code }) {
  const { copied, copy } = useCopy(code ?? "");
  if (!code) return <span className="text-admin-muted-fg">—</span>;

  return (
    <HoverPopover
      trigger={
        <span className="whitespace-nowrap rounded-admin-sm bg-admin-bg px-2 py-1 font-mono text-sm font-semibold tracking-wider text-admin-ink">
          {shortBookingCode(code)}
        </span>
      }
    >
      <div className="flex items-center gap-3">
        <div>
          <p className="text-xs text-admin-muted">Mã vé</p>
          <p className="font-mono text-sm font-semibold tracking-wider text-admin-ink">
            {code}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-8"
          aria-label="Sao chép mã vé"
          onClick={copy}
        >
          {copied ? (
            <Check className="size-3.5" />
          ) : (
            <Copy className="size-3.5" />
          )}
        </Button>
      </div>
    </HoverPopover>
  );
}

// Mirrors compute_payment_deadline in the backend (payment_expiry.py).
const NEW_DEADLINE_HINT =
  "hạn mới 6 giờ (2 giờ nếu chuyến chạy trong 24 giờ); ngoài 9h–17h thì đến 12h trưa kế tiếp. Luôn trước giờ chạy 1 tiếng.";

function hasDeparted(booking) {
  if (!booking.booking_date) return false;
  const time = String(booking.trip_start_time ?? "23:59").slice(0, 5);
  return new Date(`${booking.booking_date}T${time}:00+07:00`) <= new Date();
}

/**
 * Payment overdue → hold the seat again with a fresh deadline and email the
 * customer the payment QR once more. Hidden for other bookings and past trips.
 */
export function ResendPaymentMailButton({ booking, onChanged, className }) {
  const { confirm, dialog } = useConfirmDialog();
  if (
    !booking.payment_expired ||
    booking.payment_status === "paid" ||
    booking.payment_method !== "online_banking" ||
    hasDeparted(booking)
  ) {
    return null;
  }

  async function resend() {
    try {
      const res = await adminRestoreBooking(booking.id, {
        mode: "transfer",
        send_email: true,
      });
      const deadline = formatDeadline(res.booking?.payment_expires_at);
      toast.success(
        `Đang gửi lại mail thanh toán${deadline ? ` — hạn ${deadline}` : ""}`,
      );
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err, "Không thể gửi lại mail."));
    }
  }

  return (
    <>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className={cn("h-7", className)}
        disabled={!booking.customer_email}
        title={booking.customer_email ? undefined : "Khách không có email"}
        onClick={() =>
          confirm({
            title: "Gửi lại mail thanh toán?",
            description: `Vé được giữ chỗ lại và mail kèm mã QR gửi tới ${booking.customer_email}. Thời hạn: ${NEW_DEADLINE_HINT}`,
            destructive: false,
            onConfirm: resend,
          })
        }
      >
        <Mail className="size-3.5" />
        Gửi lại mail
      </Button>
      {dialog}
    </>
  );
}

/** Status pill; hover on pending/confirmed offers a one-click next step. */
/**
 * Cancelled → "đã giữ chỗ" again: wait for the transfer with a fresh
 * deadline, or switch to paying at the office (no deadline).
 */
function RestoreBookingPopover({ trigger, booking, onChanged }) {
  const [busy, setBusy] = useState(false);
  const [sendEmail, setSendEmail] = useState(true);
  const isTransfer = booking.payment_method === "online_banking";
  const paid = booking.payment_status === "paid";

  async function restore(mode) {
    setBusy(true);
    try {
      await adminRestoreBooking(booking.id, {
        mode,
        send_email: !!booking.customer_email && sendEmail,
      });
      toast.success("Đã khôi phục vé — đang giữ chỗ");
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err, "Không thể khôi phục vé."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <HoverPopover trigger={trigger} className="w-64 space-y-2.5">
      <p className="text-sm font-medium text-admin-ink">
        Khôi phục vé, giữ chỗ lại?
      </p>
      <p className="text-xs text-admin-muted">
        {booking.customer_name} · {ticketCountLabel(booking)} · cần còn chỗ trên
        chuyến
      </p>
      <div className="flex flex-col gap-1.5">
        {isTransfer && !paid ? (
          <Button
            type="button"
            size="sm"
            disabled={busy}
            onClick={() => restore("transfer")}
          >
            Giữ chỗ – chờ chuyển khoản
          </Button>
        ) : null}
        <Button
          type="button"
          size="sm"
          variant={isTransfer && !paid ? "outline" : "default"}
          disabled={busy}
          onClick={() => restore(paid ? "transfer" : "cash")}
        >
          {paid ? "Khôi phục vé (đã thanh toán)" : "Giữ chỗ – thu tại nhà xe"}
        </Button>
      </div>
      {isTransfer && !paid ? (
        <p className="text-xs text-admin-muted">
          Chờ chuyển khoản: {NEW_DEADLINE_HINT}
          Thu tại nhà xe: không tự hủy.
        </p>
      ) : null}
      {booking.customer_email ? (
        <label className="flex cursor-pointer items-center gap-2 text-xs text-admin-ink">
          <input
            type="checkbox"
            className="size-3.5"
            checked={sendEmail}
            onChange={(e) => setSendEmail(e.target.checked)}
          />
          Gửi email cho khách
        </label>
      ) : null}
    </HoverPopover>
  );
}

function shortDateTime(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(d.getHours())}:${pad(d.getMinutes())} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
}

/** Trash tab: who deleted it, when, the status it had, and "Khôi phục". */
export function BookingTrashCell({ booking, onChanged }) {
  const [busy, setBusy] = useState(false);
  const before = STATUS_META[booking.deleted_from_status]?.label;

  async function untrash() {
    setBusy(true);
    try {
      await adminUntrashBooking(booking.id);
      toast.success("Đã khôi phục vé từ thùng rác");
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err, "Không thể khôi phục vé."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-admin-danger-soft px-3 py-1 text-xs font-semibold text-admin-danger">
        <span className="size-1.5 rounded-full bg-admin-danger" />
        Đã xóa
      </span>
      <span className="whitespace-nowrap text-xs text-admin-muted">
        {booking.deleted_by ? `${booking.deleted_by} · ` : ""}
        {shortDateTime(booking.deleted_at)}
      </span>
      {before ? (
        <span className="whitespace-nowrap text-xs text-admin-muted">
          Trước đó: {before}
        </span>
      ) : null}
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="mt-0.5 h-7"
        disabled={busy}
        onClick={untrash}
      >
        Khôi phục
      </Button>
    </div>
  );
}

export function BookingStatusCell({ booking, onChanged, onView }) {
  const [busy, setBusy] = useState(false);
  const { confirm, dialog } = useConfirmDialog();
  const meta = STATUS_META[booking.status] ?? {
    label: booking.status,
    pill: "bg-admin-surface-hover text-admin-muted",
    dot: "bg-admin-muted",
  };

  const isPending = booking.status === "pending";
  // Paid bookings need a refund, so they are cancelled from the detail dialog.
  const canCancel =
    booking.status === "confirmed" && booking.payment_status !== "paid";

  const pill = (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold",
        meta.pill,
      )}
    >
      <span className={cn("size-1.5 rounded-full", meta.dot)} />
      {meta.label}
    </span>
  );

  if (booking.status === "cancelled") {
    return (
      <RestoreBookingPopover
        trigger={pill}
        booking={booking}
        onChanged={onChanged}
      />
    );
  }

  if (!isPending && !canCancel) return pill;

  async function run(action, done) {
    setBusy(true);
    try {
      await action();
      toast.success(done);
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err, "Không thể cập nhật."));
    } finally {
      setBusy(false);
    }
  }

  const hasEmail = !!booking.customer_email;

  function askCancel() {
    confirm({
      title: `Hủy vé ${shortBookingCode(booking.booking_code)} của ${booking.customer_name}?`,
      description: hasEmail
        ? `Email báo hủy vé sẽ được gửi tới ${booking.customer_email}.`
        : "Khách không có email, bạn cần tự báo cho khách.",
      confirmLabel: "Hủy vé",
      cancelLabel: "Đóng",
      onConfirm: () =>
        run(
          () => adminCancelBooking(booking.id),
          hasEmail ? "Đã hủy vé, đang gửi email báo khách" : "Đã hủy vé",
        ),
    });
  }

  return (
    <>
      <HoverPopover trigger={pill} className="w-60 space-y-2">
        <p className="text-sm font-medium text-admin-ink">
          {isPending ? "Xác nhận nhanh vé này?" : "Vé chưa thanh toán"}
        </p>
        <p className="text-xs text-admin-muted">
          {booking.customer_name} · {ticketCountLabel(booking)}
        </p>
        <div className="flex gap-2">
          {isPending ? (
            <Button
              type="button"
              size="sm"
              className="flex-1"
              disabled={busy}
              onClick={() =>
                run(() => adminConfirmBooking(booking.id), "Đã cập nhật")
              }
            >
              Xác nhận đặt vé
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              variant="destructive"
              className="flex-1"
              disabled={busy}
              onClick={askCancel}
            >
              {hasEmail ? "Hủy vé & báo khách" : "Hủy vé"}
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-8"
            aria-label="Xem chi tiết"
            onClick={onView}
          >
            <Eye className="size-3.5" />
          </Button>
        </div>
      </HoverPopover>
      {dialog}
    </>
  );
}

const PAYMENT_METHOD_LABELS = {
  online_banking: "Chuyển khoản",
  cash_on_pickup: "Tại nhà xe",
};

const PAYMENT_STATE_META = {
  paid: {
    label: "Đã thanh toán",
    pill: "bg-admin-success-soft text-admin-success",
    dot: "bg-admin-success",
  },
  awaiting_transfer: {
    label: "Chờ chuyển khoản",
    pill: "bg-admin-warn-soft text-admin-warn",
    dot: "bg-admin-warn",
  },
  expired: {
    label: "Quá hạn thanh toán",
    pill: "bg-admin-danger-soft text-admin-danger",
    dot: "bg-admin-danger",
  },
  unpaid: {
    label: "Chưa thanh toán",
    pill: "bg-admin-surface-hover text-admin-muted",
    dot: "bg-admin-muted",
  },
};

function formatDeadline(value) {
  if (!value) return "";
  const d = new Date(value);
  const time = d.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  });
  // Off-hours deadlines fall on the next day: say which day.
  if (d.toDateString() === new Date().toDateString()) return time;
  return `${time} ${d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" })}`;
}

/** Payment method + payment state of a booking, as shown to admins. */
export function bookingPaymentInfo(booking) {
  const stateKey =
    booking.payment_status === "paid"
      ? "paid"
      : booking.payment_expired
        ? "expired"
        : booking.payment_expires_at
          ? "awaiting_transfer"
          : "unpaid";
  return {
    methodLabel:
      PAYMENT_METHOD_LABELS[booking.payment_method] ?? booking.payment_method,
    state: PAYMENT_STATE_META[stateKey],
    deadline:
      stateKey === "awaiting_transfer"
        ? formatDeadline(booking.payment_expires_at)
        : "",
  };
}

const vnd = new Intl.NumberFormat("vi-VN");

function formatDateTime(value) {
  if (!value) return "";
  const d = new Date(value.endsWith?.("Z") ? value : `${value}Z`);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
  });
}

/**
 * Payment state pill with the method (and transfer deadline) underneath.
 * With `onEdit`, hovering shows what was collected and a "Sửa thu tiền" button.
 * With `onChanged`, overdue bookings get a "Gửi lại mail" button.
 */
export function BookingPaymentCell({ booking, className, onEdit, onChanged }) {
  const { methodLabel, state, deadline } = bookingPaymentInfo(booking);
  const paid = booking.payment_status === "paid";
  const paidAmount = booking.paid_amount ?? (paid ? booking.total_price : null);
  const discount =
    paid && paidAmount != null ? booking.total_price - paidAmount : 0;
  const viaLabel = PAID_VIA_LABELS[booking.paid_via];

  const pill = (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold",
        state.pill,
      )}
    >
      <span className={cn("size-1.5 rounded-full", state.dot)} />
      {state.label}
    </span>
  );

  const subline = (
    <span className="whitespace-nowrap text-xs text-admin-muted">
      {paid && viaLabel ? `${viaLabel}` : methodLabel}
      {paid &&
      booking.paid_via === "cash" &&
      booking.payment_method === "online_banking"
        ? " (đặt QR)"
        : ""}
      {paid && booking.paid_via === "partner_office" && booking.payment_note ? (
        <span
          className="inline-block max-w-40 truncate align-bottom"
          title={booking.payment_note}
        >
          : {booking.payment_note}
        </span>
      ) : null}
      {deadline ? ` · hạn ${deadline}` : ""}
      {discount > 0 ? (
        <span className="text-admin-warn"> · giảm {vnd.format(discount)}đ</span>
      ) : discount < 0 ? (
        <span className="text-admin-success">
          {" "}
          · thu thêm {vnd.format(-discount)}đ
        </span>
      ) : null}
    </span>
  );

  return (
    <div className={cn("flex flex-col items-start gap-1", className)}>
      {onEdit ? (
        <HoverPopover trigger={pill} className="w-64 space-y-2">
          <div className="space-y-1 text-sm">
            <div className="flex justify-between gap-3">
              <span className="text-admin-muted">Khách chọn</span>
              <span className="text-admin-ink">{methodLabel}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-admin-muted">Giá vé</span>
              <span className="tabular-nums text-admin-ink">
                {vnd.format(booking.total_price)}đ
              </span>
            </div>
            {paid ? (
              <>
                <div className="flex justify-between gap-3">
                  <span className="text-admin-muted">Thực thu</span>
                  <span className="font-semibold tabular-nums text-admin-success">
                    {vnd.format(paidAmount)}đ
                  </span>
                </div>
                {viaLabel ? (
                  <div className="flex justify-between gap-3">
                    <span className="text-admin-muted">Thu bằng</span>
                    <span className="text-admin-ink">{viaLabel}</span>
                  </div>
                ) : null}
                {booking.paid_at ? (
                  <div className="flex justify-between gap-3">
                    <span className="text-admin-muted">Lúc</span>
                    <span className="text-admin-ink">
                      {formatDateTime(booking.paid_at)}
                    </span>
                  </div>
                ) : null}
              </>
            ) : null}
            {booking.payment_note ? (
              <p className="rounded-admin-sm bg-admin-bg px-2 py-1 text-xs text-admin-muted">
                {booking.payment_note}
              </p>
            ) : null}
          </div>
          <Button type="button" size="sm" className="w-full" onClick={onEdit}>
            <Wallet className="size-3.5" />
            {paid ? "Sửa thu tiền" : "Ghi nhận đã thu tiền"}
          </Button>
        </HoverPopover>
      ) : (
        pill
      )}
      {subline}
      {onChanged ? (
        <ResendPaymentMailButton booking={booking} onChanged={onChanged} />
      ) : null}
    </div>
  );
}

/** "Hà Nội → Sa Pa" (province names), falling back to the route name. */
export function bookingRouteLabel(booking) {
  if (booking.route_from && booking.route_to) {
    return { from: booking.route_from, to: booking.route_to };
  }
  return booking.route_name ? { name: booking.route_name } : null;
}

/** Pickup (stop or hotel address) and dropoff stop names. */
export function bookingStops(booking) {
  const { hotelPickupAddress } = parseBookingNotes(booking.notes);
  return {
    pickup:
      booking.pickup_stop_name ??
      (hotelPickupAddress ? `KS: ${hotelPickupAddress}` : null),
    dropoff: booking.dropoff_stop_name,
  };
}

/** Route "from → to" with pickup/dropoff stops underneath. */
const BUS_KINDS = [
  {
    test: /cabin.*(double|đôi|doi)/i,
    label: "Cabin đôi",
    cls: "bg-violet-100 text-violet-800 ring-violet-200",
  },
  {
    test: /cabin/i,
    label: "Cabin đơn",
    cls: "bg-sky-100 text-sky-800 ring-sky-200",
  },
  {
    test: /sleeper|giường|giuong/i,
    label: "Giường nằm",
    cls: "bg-amber-100 text-amber-900 ring-amber-200",
  },
  {
    test: /limousine|limo/i,
    label: "Limousine",
    cls: "bg-emerald-100 text-emerald-800 ring-emerald-200",
  },
];

/** Bus the customer booked, colour-coded by kind (cabin đôi / đơn / giường). */
/** "Cabin đôi · 22" from a bus name like "VIP 22 cabin double". */
export function busTypeLabel(name, separator = " · ") {
  if (!name) return "";
  const kind = BUS_KINDS.find((k) => k.test.test(name));
  const size = name.match(/\b(\d{2})\b/)?.[1];
  return kind ? `${kind.label}${size ? `${separator}${size}` : ""}` : name;
}

/** Every ticket type of a booking, main type first. */
export function bookingTickets(booking) {
  return [
    { name: booking.bus_name, quantity: booking.quantity },
    ...(booking.extra_tickets ?? []).map((t) => ({
      name: t.bus_name,
      quantity: t.quantity,
    })),
  ];
}

/** "2 vé", or "3 vé (2 Cabin đôi + 1 Cabin đơn)" when types are mixed. */
export function ticketCountLabel(booking) {
  const tickets = bookingTickets(booking);
  const total = tickets.reduce((sum, t) => sum + t.quantity, 0);
  if (tickets.length === 1) return `${total} vé`;
  const parts = tickets.map(({ name, quantity }) => {
    const kind = BUS_KINDS.find((k) => k.test.test(name ?? ""));
    return `${quantity} ${kind?.label ?? name}`;
  });
  return `${total} vé (${parts.join(" + ")})`;
}

/** Customer's own note, without system lines like "[PAYMENT_EXPIRED]: …". */
function customerNoteText(notes) {
  const { customerNotes } = parseBookingNotes(notes);
  if (!customerNotes) return "";
  return customerNotes
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !/^\[[A-Z_]+\]:/.test(line))
    .join(" ")
    .replace(/^\[CUSTOMER_NOTE\]:\s*/, "");
}

const WEEKDAYS = ["CN", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"];

/**
 * Booking as a message for the dispatcher / driver (Zalo, WhatsApp): trip,
 * then customer, then pickup/dropoff, one labelled detail per line.
 */
export function bookingSummaryText(booking) {
  const route = bookingRouteLabel(booking);
  const routeText = route ? (route.name ?? `${route.from} → ${route.to}`) : "";
  const time = booking.trip_start_time
    ? String(booking.trip_start_time).slice(0, 5)
    : "";
  const [y, m, d] = String(booking.booking_date ?? "").split("-");
  const date = d
    ? `${WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}, ${d}/${m}/${y}`
    : "";
  const { pickup, dropoff } = bookingStops(booking);
  const line = (label, value) => (value ? `${label}: ${value}` : "");
  const blocks = [
    [
      routeText.toLocaleUpperCase("vi"),
      line("Giờ chạy", [time, date].filter(Boolean).join(" - ")),
      line(
        "Loại xe",
        bookingTickets(booking)
          .map((t) => busTypeLabel(t.name, " "))
          .join(" + "),
      ),
      line("Số vé", ticketCountLabel(booking).replace(" vé", "")),
    ],
    [
      line("Khách", booking.customer_name),
      line("SĐT", booking.customer_phone),
    ],
    [
      pickup?.startsWith("KS: ")
        ? line("Đón tại KS", pickup.slice(4))
        : line("Đón", pickup),
      line("Trả", dropoff),
      line("Ghi chú", customerNoteText(booking.notes)),
    ],
  ];
  return blocks
    .map((lines) => lines.filter(Boolean).join("\n"))
    .filter(Boolean)
    .join("\n\n");
}

/** One click: copy the booking summary text. */
export function CopyBookingInfoButton({ booking }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(bookingSummaryText(booking));
      setCopied(true);
      toast.success("Đã copy thông tin vé");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Không thể sao chép.");
    }
  }
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={cn("size-7", copied && "text-admin-success")}
      aria-label="Copy thông tin vé"
      title="Copy thông tin vé (tên, SĐT, tuyến, giờ, đón/trả)"
      onClick={copy}
    >
      {copied ? (
        <Check className="size-3.5" />
      ) : (
        <ClipboardCopy className="size-3.5" />
      )}
    </Button>
  );
}

export function BusTypeBadge({ name }) {
  if (!name) return null;
  const kind = BUS_KINDS.find((k) => k.test.test(name));
  const label = busTypeLabel(name);
  return (
    <span
      title={name}
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-xs font-semibold ring-1 ring-inset",
        kind?.cls ?? "bg-admin-bg text-admin-ink ring-admin-border",
      )}
    >
      <BusFront className="size-3" />
      {label}
    </span>
  );
}

export function BookingRouteCell({ booking, children }) {
  const route = bookingRouteLabel(booking);
  const { pickup, dropoff } = bookingStops(booking);
  return (
    <div className="flex w-60 flex-col items-start gap-1 max-md:w-full">
      <div className="flex flex-wrap gap-1">
        {bookingTickets(booking).map((t, i) => (
          <BusTypeBadge key={i} name={t.name} />
        ))}
      </div>
      {route ? (
        <span
          className="flex flex-wrap items-center gap-x-1.5 font-semibold text-admin-ink"
          title={booking.route_name ?? undefined}
        >
          {route.name ?? (
            <>
              <span>{route.from}</span>
              <ArrowRight className="size-3.5 shrink-0 text-admin-muted" />
              <span>{route.to}</span>
            </>
          )}
        </span>
      ) : null}
      {children}
      {pickup || dropoff ? (
        <div className="grid w-full grid-cols-[auto_1fr] gap-x-1.5 text-xs">
          <span className="text-admin-muted-fg">Đón</span>
          <span className="truncate text-admin-muted" title={pickup ?? ""}>
            {pickup ?? "—"}
          </span>
          <span className="text-admin-muted-fg">Trả</span>
          <span className="truncate text-admin-muted" title={dropoff ?? ""}>
            {dropoff ?? "—"}
          </span>
        </div>
      ) : null}
    </div>
  );
}
