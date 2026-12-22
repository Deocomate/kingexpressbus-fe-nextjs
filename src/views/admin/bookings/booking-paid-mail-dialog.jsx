"use client";

import { toast } from "sonner";
import { adminSendBookingPaymentEmail } from "@/services/admin-bookings";
import { getErrorMessage } from "@/services/admin-api";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";

/**
 * Why the "đã thanh toán" email can't be sent; null when it can.
 * Mirrors `paid_mail_blocker` in the backend's booking_payment.py.
 */
export function paidMailBlocker(booking) {
  if (booking.payment_status !== "paid") return "Vé chưa ghi nhận đã thu tiền";
  if (booking.status !== "confirmed")
    return "Chỉ gửi được khi vé ở trạng thái Đã xác nhận";
  if (!booking.customer_email) return "Khách không có email";
  return null;
}

/** Asks whether to email the customer that their payment was received. */
export function BookingPaidMailDialog({ booking, onClose }) {
  if (!booking) return null;

  async function send() {
    try {
      await adminSendBookingPaymentEmail(booking.id);
      toast.success(`Đã chuyển email tới ${booking.customer_email} để gửi`);
    } catch (err) {
      toast.error(getErrorMessage(err, "Không gửi được email."));
    }
  }

  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title="Gửi email đã thanh toán cho khách?"
      description={`Báo cho ${booking.customer_name} (${booking.customer_email}) rằng nhà xe đã nhận được thanh toán và chỗ đã được giữ.`}
      confirmLabel="Gửi email"
      cancelLabel="Không gửi"
      destructive={false}
      onConfirm={send}
    />
  );
}
