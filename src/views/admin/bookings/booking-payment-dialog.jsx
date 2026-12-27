"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { adminUpdateBookingPayment } from "@/services/admin-bookings";
import { getErrorMessage } from "@/services/admin-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ticketCountLabel } from "@/views/admin/bookings/booking-table-cells";
import { shortBookingCode } from "@/utils/booking-code";
import { cn } from "@/utils/cn";

const currency = new Intl.NumberFormat("vi-VN");
const DISCOUNTS = [50_000, 100_000];

export const PAID_VIA_LABELS = {
  cash: "Tiền mặt",
  bank_transfer: "Chuyển khoản",
  partner_office: "Thu hộ",
};

export function Segmented({ value, onChange, options, className }) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-1 rounded-admin-md bg-admin-bg p-1",
        className,
      )}
    >
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          aria-pressed={value === opt.value}
          onClick={() => onChange(opt.value)}
          className={cn(
            "rounded-admin-sm px-3 py-1.5 text-sm font-medium transition-colors",
            value === opt.value
              ? "bg-admin-surface text-admin-ink shadow-sm"
              : "text-admin-muted hover:text-admin-ink",
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

export function digitsOnly(text) {
  const n = Number(String(text).replace(/\D/g, ""));
  return Number.isFinite(n) ? n : 0;
}

/**
 * Edit whether a booking's money was collected, how, and how much.
 * `onSaved` gets the updated booking and whether it just became paid.
 */
export function BookingPaymentDialog({ booking, open, onOpenChange, onSaved }) {
  const [status, setStatus] = useState("unpaid");
  const [via, setVia] = useState("cash");
  const [amount, setAmount] = useState(0);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !booking) return;
    const paid = booking.payment_status === "paid";
    // Opening the editor almost always means "money was just collected".
    setStatus("paid");
    setVia(
      booking.paid_via ??
        (paid && booking.payment_method === "online_banking"
          ? "bank_transfer"
          : "cash"),
    );
    setAmount(booking.paid_amount ?? booking.total_price);
    setNote(booking.payment_note ?? "");
  }, [open, booking]);

  if (!booking) return null;

  const total = booking.total_price;
  const discount = total - amount;

  async function handleSave() {
    setSaving(true);
    try {
      const result = await adminUpdateBookingPayment(booking.id, {
        payment_status: status,
        paid_amount: status === "paid" ? amount : null,
        paid_via: status === "paid" ? via : null,
        payment_note: note.trim() || null,
      });
      toast.success("Đã cập nhật thanh toán");
      onOpenChange(false);
      onSaved?.(
        result.booking,
        status === "paid" && booking.payment_status !== "paid",
      );
    } catch (err) {
      toast.error(getErrorMessage(err, "Không thể cập nhật thanh toán."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>
            Thu tiền · {shortBookingCode(booking.booking_code)}
          </DialogTitle>
        </DialogHeader>
        <DialogBody className="space-y-4">
          <p className="text-sm text-admin-muted">
            {booking.customer_name} · {ticketCountLabel(booking)} · Tổng{" "}
            <span className="font-semibold text-admin-ink">
              {currency.format(total)}đ
            </span>
          </p>

          <div className="space-y-1.5">
            <Label>Trạng thái</Label>
            <Segmented
              value={status}
              onChange={setStatus}
              options={[
                { value: "paid", label: "Đã thu tiền" },
                { value: "unpaid", label: "Chưa thu" },
              ]}
            />
          </div>

          {status === "paid" ? (
            <>
              <div className="space-y-1.5">
                <Label>Hình thức thu</Label>
                <Segmented
                  className="grid-cols-3"
                  value={via}
                  onChange={setVia}
                  options={[
                    { value: "cash", label: "Tiền mặt" },
                    { value: "bank_transfer", label: "Chuyển khoản" },
                    { value: "partner_office", label: "Thu hộ" },
                  ]}
                />
                {via === "partner_office" ? (
                  <p className="text-xs text-admin-muted">
                    Văn phòng khác thu giúp, bạn chưa cầm tiền. Ghi nơi thu vào
                    ghi chú bên dưới.
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="paid-amount">Số tiền thực thu</Label>
                <div className="relative">
                  <Input
                    id="paid-amount"
                    inputMode="numeric"
                    value={currency.format(amount)}
                    onChange={(e) => setAmount(digitsOnly(e.target.value))}
                    className="pr-8 text-right font-semibold tabular-nums"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-admin-muted">
                    đ
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setAmount(total)}
                  >
                    Đủ {currency.format(total)}đ
                  </Button>
                  {DISCOUNTS.filter((d) => d < total).map((d) => (
                    <Button
                      key={d}
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setAmount(total - d)}
                    >
                      Giảm {d / 1000}k
                    </Button>
                  ))}
                </div>
                {discount > 0 ? (
                  <p className="text-xs text-admin-warn">
                    Giảm {currency.format(discount)}đ so với giá vé
                  </p>
                ) : discount < 0 ? (
                  <p className="text-xs text-admin-success">
                    Thu thêm {currency.format(-discount)}đ so với giá vé — ghi
                    lý do vào ghi chú (VD: đổi 1 cabin đôi sang 2 cabin đơn)
                  </p>
                ) : null}
              </div>
            </>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="payment-note">Ghi chú thu tiền</Label>
            <Input
              id="payment-note"
              maxLength={255}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                status === "paid" && via === "partner_office"
                  ? "VD: VP Sa Pa thu hộ, chưa chuyển lại tiền"
                  : "VD: giảm 50k / đổi sang 2 cabin đơn, thu tại VP Hà Nội"
              }
            />
          </div>
        </DialogBody>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
          >
            Đóng
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={saving}
            onClick={handleSave}
          >
            Lưu
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
