"use client";

import { useState } from "react";
import { Mail } from "lucide-react";
import { toast } from "sonner";
import {
  adminCancelBooking,
  adminCompleteBooking,
  adminConfirmBooking,
} from "@/services/admin-bookings";
import { parseBookingNotes } from "@/utils/booking-notes";
import {
  BookingPaymentCell,
  ResendPaymentMailButton,
  bookingRouteLabel,
  bookingStops,
  bookingTickets,
  ticketCountLabel,
} from "@/views/admin/bookings/booking-table-cells";
import { paidMailBlocker } from "@/views/admin/bookings/booking-paid-mail-dialog";
import { getErrorMessage } from "@/services/admin-api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useConfirmDialog } from "@/components/admin/confirm-dialog";

const STATUS_LABEL = {
  pending: "Chờ xác nhận",
  confirmed: "Đã xác nhận",
  completed: "Hoàn thành",
  cancelled: "Đã hủy",
};

const currency = new Intl.NumberFormat("vi-VN");

function Row({ label, value }) {
  return (
    <div className="flex justify-between gap-4 border-b border-admin-border py-2 text-sm last:border-0">
      <span className="shrink-0 text-admin-muted">{label}</span>
      <div className="text-right text-admin-ink">{value}</div>
    </div>
  );
}

export function BookingDetailDialog({
  booking,
  open,
  onOpenChange,
  onChanged,
  onEditPayment,
  onSendPaidMail,
}) {
  const [pending, setPending] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const { confirm, dialog } = useConfirmDialog();

  if (!booking) return null;

  const { hotelPickupAddress, customerNotes } = parseBookingNotes(
    booking.notes,
  );
  const route = bookingRouteLabel(booking);
  const stops = bookingStops(booking);
  const mailBlocker = paidMailBlocker(booking);

  async function run(action) {
    setPending(true);
    try {
      await action();
      toast.success("Đã cập nhật");
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err, "Không thể cập nhật."));
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="md" headerVariant="primary">
        <DialogHeader variant="primary">
          <DialogTitle variant="primary">
            Đặt vé {booking.booking_code}
          </DialogTitle>
        </DialogHeader>
        <DialogBody>
          <Row
            label="Trạng thái"
            value={
              <Badge>{STATUS_LABEL[booking.status] ?? booking.status}</Badge>
            }
          />
          <Row label="Khách hàng" value={booking.customer_name} />
          <Row label="Điện thoại" value={booking.customer_phone} />
          <Row label="Email" value={booking.customer_email ?? "—"} />
          <Row
            label="Ngày đặt"
            value={
              booking.created_at
                ? new Date(booking.created_at).toLocaleString("vi-VN", {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "—"
            }
          />
          <Row
            label="Tuyến"
            value={route ? (route.name ?? `${route.from} → ${route.to}`) : "—"}
          />
          {booking.pickup_stop_name ? (
            <Row label="Điểm đón" value={booking.pickup_stop_name} />
          ) : null}
          <Row label="Điểm trả" value={stops.dropoff ?? "—"} />
          {booking.bus_name ? (
            <Row label="Xe" value={bookingTickets(booking).map((t) => t.name).join(" + ")} />
          ) : null}
          <Row
            label="Ngày đi"
            value={[
              booking.trip_start_time
                ? String(booking.trip_start_time).slice(0, 5)
                : null,
              String(booking.booking_date).split("-").reverse().join("/"),
            ]
              .filter(Boolean)
              .join(" · ")}
          />
          <Row label="Số lượng" value={ticketCountLabel(booking)} />
          <Row
            label="Tổng tiền"
            value={`${currency.format(booking.total_price)}đ`}
          />
          <Row
            label="Thanh toán"
            value={
              <BookingPaymentCell booking={booking} className="items-end" />
            }
          />
          {booking.payment_status === "paid" && booking.paid_amount != null ? (
            <Row
              label="Thực thu"
              value={`${currency.format(booking.paid_amount)}đ`}
            />
          ) : null}
          {booking.payment_note ? (
            <Row label="Ghi chú thu tiền" value={booking.payment_note} />
          ) : null}
          {booking.contacted_by ? (
            <Row
              label="Liên hệ"
              value={`${booking.contacted_by} đã liên hệ${
                booking.contacted_at
                  ? ` · ${new Date(booking.contacted_at).toLocaleString(
                      "vi-VN",
                      {
                        hour: "2-digit",
                        minute: "2-digit",
                        day: "2-digit",
                        month: "2-digit",
                      },
                    )}`
                  : ""
              }`}
            />
          ) : null}
          {booking.staff_note ? (
            <Row label="Ghi chú nội bộ" value={booking.staff_note} />
          ) : null}
          {booking.surcharge_reason_snapshot ? (
            <Row
              label="Lý do phụ thu"
              value={booking.surcharge_reason_snapshot}
            />
          ) : null}
          {hotelPickupAddress ? (
            <Row label="Đón tại khách sạn" value={hotelPickupAddress} />
          ) : null}
          {customerNotes ? <Row label="Ghi chú" value={customerNotes} /> : null}
        </DialogBody>
        <DialogFooter className="flex-col gap-2 sm:flex-col">
          {onEditPayment ? (
            <Button
              type="button"
              variant="outline"
              className="w-full"
              size="sm"
              onClick={onEditPayment}
            >
              {booking.payment_status === "paid"
                ? "Sửa thu tiền"
                : "Ghi nhận đã thu tiền"}
            </Button>
          ) : null}
          <ResendPaymentMailButton
            booking={booking}
            onChanged={onChanged}
            className="h-9 w-full"
          />
          {onSendPaidMail && booking.payment_status === "paid" ? (
            <div className="w-full space-y-1">
              <Button
                type="button"
                variant="outline"
                className="w-full"
                size="sm"
                disabled={!!mailBlocker}
                onClick={onSendPaidMail}
              >
                <Mail className="size-3.5" />
                Gửi email đã thanh toán cho khách
              </Button>
              {mailBlocker ? (
                <p className="text-center text-xs text-admin-muted">
                  {mailBlocker}
                </p>
              ) : null}
            </div>
          ) : null}
          {booking.status === "pending" ? (
            <Button
              type="button"
              className="w-full"
              size="sm"
              disabled={pending}
              onClick={() =>
                confirm({
                  title: "Xác nhận đặt vé này?",
                  destructive: false,
                  onConfirm: () => run(() => adminConfirmBooking(booking.id)),
                })
              }
            >
              Xác nhận đặt vé
            </Button>
          ) : null}
          {booking.status === "confirmed" ? (
            <Button
              type="button"
              className="w-full"
              size="sm"
              disabled={pending}
              onClick={() =>
                confirm({
                  title: "Đánh dấu hoàn thành chuyến đi?",
                  destructive: false,
                  onConfirm: () => run(() => adminCompleteBooking(booking.id)),
                })
              }
            >
              Hoàn thành
            </Button>
          ) : null}
          {booking.status !== "cancelled" && booking.status !== "completed" ? (
            <div className="w-full space-y-2">
              <Textarea
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Lý do hủy (tùy chọn)"
                rows={2}
              />
              <Button
                type="button"
                variant="destructive"
                className="w-full"
                size="sm"
                disabled={pending}
                onClick={() =>
                  confirm({
                    title: "Hủy đặt vé này?",
                    onConfirm: () =>
                      run(() => adminCancelBooking(booking.id, cancelReason)),
                  })
                }
              >
                Hủy đặt vé
              </Button>
            </div>
          ) : null}
        </DialogFooter>
        {dialog}
      </DialogContent>
    </Dialog>
  );
}

/** @deprecated Use BookingDetailDialog */
export const BookingDetailSheet = BookingDetailDialog;
