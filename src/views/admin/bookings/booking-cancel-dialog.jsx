"use client";

import { useState } from "react";
import { toast } from "sonner";
import { adminCancelBooking } from "@/services/admin-bookings";
import { getErrorMessage } from "@/services/admin-api";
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
import { shortBookingCode } from "@/utils/booking-code";

/** `text` goes to the customer's email as is, so it is bilingual like the email. */
const REASONS = [
  { label: "Hết chỗ", text: "Hết chỗ / Fully booked" },
  {
    label: "Quá hạn thanh toán",
    text: "Quá hạn thanh toán / Payment deadline passed",
  },
  {
    label: "Không liên hệ được khách",
    text: "Không liên hệ được với Quý khách / We could not contact you",
  },
  {
    label: "Khách yêu cầu hủy",
    text: "Hủy theo yêu cầu của Quý khách / Cancelled at your request",
  },
  {
    label: "Chuyến không chạy",
    text: "Chuyến xe không hoạt động / This trip is not operating",
  },
  { label: "Đặt vé trùng", text: "Đặt vé trùng / Duplicate booking" },
];
const OTHER = "other";
const NONE = "none";

function CancelForm({ booking, onClose, onCancelled }) {
  const [choice, setChoice] = useState("");
  const [custom, setCustom] = useState("");
  const [pending, setPending] = useState(false);

  const hasEmail = !!booking.customer_email;
  const reason =
    choice === OTHER ? custom.trim() : (REASONS[choice]?.text ?? "");
  const ready = choice !== "" && (choice !== OTHER || reason !== "");

  async function submit() {
    setPending(true);
    try {
      await adminCancelBooking(booking.id, reason);
      toast.success(
        hasEmail ? "Đã hủy vé, đang gửi email báo khách" : "Đã hủy vé",
      );
      onClose();
      onCancelled();
    } catch (err) {
      toast.error(getErrorMessage(err, "Không thể hủy vé."));
      setPending(false);
    }
  }

  const options = [
    ...REASONS.map((r, i) => ({ value: String(i), label: r.label })),
    { value: OTHER, label: "Lý do khác (tự nhập)" },
    { value: NONE, label: "Không ghi lý do" },
  ];

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          Hủy vé {shortBookingCode(booking.booking_code)} của{" "}
          {booking.customer_name}?
        </DialogTitle>
      </DialogHeader>
      <DialogBody className="space-y-3">
        <fieldset className="grid gap-1">
          <legend className="mb-1 text-sm font-medium text-admin-ink">
            Lý do hủy
          </legend>
          {options.map((option) => (
            <label
              key={option.value}
              className="flex cursor-pointer items-center gap-2 rounded-admin-sm border border-admin-border px-3 py-2 text-sm text-admin-ink has-checked:border-admin-primary has-checked:bg-admin-primary-soft"
            >
              <input
                type="radio"
                name="cancel-reason"
                value={option.value}
                checked={choice === option.value}
                onChange={(e) => setChoice(e.target.value)}
              />
              {option.label}
            </label>
          ))}
        </fieldset>
        {choice === OTHER ? (
          <Textarea
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            placeholder="Nhập lý do (khách đọc được, nên ghi cả tiếng Anh)"
            rows={2}
            autoFocus
          />
        ) : null}
        <p className="text-sm text-admin-muted">
          {hasEmail
            ? `Email báo hủy vé sẽ được gửi tới ${booking.customer_email}.`
            : "Khách không có email, bạn cần tự báo cho khách."}
          {hasEmail && reason ? ` Lý do trong email: “${reason}”.` : ""}
        </p>
      </DialogBody>
      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onClose}
          disabled={pending}
        >
          Đóng
        </Button>
        <Button
          type="button"
          variant="destructive"
          size="sm"
          onClick={submit}
          disabled={pending || !ready}
        >
          {pending ? "Đang xử lý…" : "Hủy vé"}
        </Button>
      </DialogFooter>
    </>
  );
}

/** Asks why before cancelling; the reason is emailed to the customer. */
export function CancelBookingDialog({
  booking,
  open,
  onOpenChange,
  onCancelled,
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm">
        {/* Mounted only while open, so the choice starts empty every time. */}
        <CancelForm
          booking={booking}
          onClose={() => onOpenChange(false)}
          onCancelled={onCancelled}
        />
      </DialogContent>
    </Dialog>
  );
}
