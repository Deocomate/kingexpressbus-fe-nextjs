"use client";

/**
 * "Vé nhanh": a ticket for a customer who booked over WhatsApp instead of the
 * website. One short form; the booking is saved as confirmed (no email) and
 * `onCreated` opens the ticket to send.
 */
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Ticket } from "lucide-react";
import { toast } from "sonner";
import { getTripDetail, listRoutes, searchTrips } from "@/services/booking-api";
import { adminCreateBooking } from "@/services/admin-bookings";
import { getErrorMessage } from "@/services/admin-api";
import { ApiError } from "@/services/api-base";
import { contactErrorFromApi } from "@/components/client/forms/contact-validation";
import { DatePicker, toApiDate } from "@/components/admin/date-picker";
import { useConfirmDialog } from "@/components/admin/confirm-dialog";
import { SearchableSelect } from "@/components/admin/searchable-select";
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
import {
  Segmented,
  digitsOnly,
} from "@/views/admin/bookings/booking-payment-dialog";
import { busTypeLabel } from "@/views/admin/bookings/booking-table-cells";
import {
  ExtraTicketsField,
  closedTrips,
  closedTripsWarning,
  extraTickets,
  isFull,
  mixableTrips,
  seatsLabel,
  tripPrice,
} from "@/views/admin/bookings/extra-tickets-field";
import { cn } from "@/utils/cn";

const currency = new Intl.NumberFormat("vi-VN");
const HOTEL = "hotel";

function Field({ label, htmlFor, className, children }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}

const stopOptions = (stops, exclude) =>
  stops
    .filter((s) => s.stop_type !== exclude)
    .map((s) => ({ value: String(s.stop_id), label: s.name }));

function QuickTicketForm({ onClose, onCreated }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [date, setDate] = useState(() => toApiDate(new Date()));
  const [routeId, setRouteId] = useState("");
  const [tripId, setTripId] = useState(null);
  const [extraCounts, setExtraCounts] = useState({});
  const [pickedPickup, setPickup] = useState("");
  const [hotel, setHotel] = useState("");
  const [pickedDropoff, setDropoff] = useState("");
  const [paidVia, setPaidVia] = useState("unpaid");
  const [editedAmount, setAmount] = useState(null); // null: the full price
  const [paymentNote, setPaymentNote] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const { confirm, dialog } = useConfirmDialog();

  const routesQuery = useQuery({
    queryKey: ["quick-ticket-routes"],
    queryFn: () => listRoutes(),
  });
  const route = routesQuery.data?.find((r) => String(r.id) === routeId);

  // Seats and prices move while the office is typing: never from cache.
  const tripsQuery = useQuery({
    queryKey: ["quick-ticket-trips", routeId, date],
    queryFn: () =>
      searchTrips({
        originProvinceId: route.province_start_id,
        destinationProvinceId: route.province_end_id,
        date,
      }),
    enabled: !!route && !!date,
    staleTime: 0,
  });
  const trips = (tripsQuery.data ?? [])
    .filter((t) => String(t.route_id) === routeId)
    .sort((a, b) => a.start_time.localeCompare(b.start_time));
  const trip = trips.find((t) => t.trip_id === tripId);

  const detailQuery = useQuery({
    queryKey: ["quick-ticket-trip", tripId, date],
    queryFn: () => getTripDetail(tripId, date),
    enabled: !!trip,
    staleTime: 0,
  });
  const detail = trip ? detailQuery.data : null;
  const stops = detail?.stops ?? [];
  const pickups = stopOptions(stops, "dropoff");
  if (detail?.available_hotel_pickup) {
    pickups.push({ value: HOTEL, label: "Đón tại khách sạn" });
  }
  const dropoffs = stopOptions(stops, "pickup");
  // A stop left over from another route does not count; a lone stop is picked.
  const choose = (picked, options) =>
    options.some((o) => o.value === picked)
      ? picked
      : options.length === 1
        ? options[0].value
        : "";
  const pickup = choose(pickedPickup, pickups);
  const dropoff = choose(pickedDropoff, dropoffs);

  const count = digitsOnly(quantity);
  const unitPrice = detail?.price_breakdown?.final_unit_price ?? null;
  const mixable = mixableTrips(trip, trips);
  const extras = extraTickets(mixable, extraCounts);
  const extrasTotal = mixable.reduce(
    (sum, t) => sum + tripPrice(t) * (extraCounts[t.trip_id] ?? 0),
    0,
  );
  const total = unitPrice == null ? null : unitPrice * count + extrasTotal;
  const amount = editedAmount ?? total ?? 0;

  function missing() {
    if (!phone.trim()) return "Nhập số WhatsApp của khách.";
    if (!name.trim()) return "Nhập tên khách.";
    if (count < 1) return "Số vé phải từ 1.";
    if (!trip) return "Chọn chuyến xe.";
    if (total == null) return "Chưa tải được giá vé, thử lại sau giây lát.";
    if (!pickup) return "Chọn điểm đón.";
    if (pickup === HOTEL && !hotel.trim()) return "Nhập địa chỉ khách sạn.";
    if (!dropoff) return "Chọn điểm trả.";
    return null;
  }

  function submit(e) {
    e.preventDefault();
    const problem = missing();
    if (problem) {
      toast.error(problem);
      return;
    }
    const closed = closedTrips(trip, mixable, extraCounts);
    if (closed.length) {
      confirm({
        ...closedTripsWarning(closed, date),
        onConfirm: () => create(true),
      });
    } else {
      create(false);
    }
  }

  async function create(allowBlocked) {
    setSaving(true);
    try {
      const booking = await adminCreateBooking({
        trip_id: trip.trip_id,
        booking_date: date,
        quantity: count,
        customer_name: name.trim(),
        customer_phone: phone.trim(),
        pickup_stop_id: pickup === HOTEL ? null : Number(pickup),
        is_hotel_pickup: pickup === HOTEL,
        hotel_pickup_address: pickup === HOTEL ? hotel.trim() : null,
        dropoff_stop_id: Number(dropoff),
        total_price: total,
        extra_tickets: extras,
        payment_method: "cash_on_pickup",
        notes: notes.trim() || null,
        issue_ticket: true,
        allow_blocked: allowBlocked,
        payment:
          paidVia === "unpaid"
            ? null
            : {
                payment_status: "paid",
                paid_via: paidVia,
                paid_amount: amount,
                payment_note: paymentNote.trim() || null,
              },
      });
      toast.success(`Đã tạo vé ${booking.booking_code}`);
      onCreated(booking);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        tripsQuery.refetch();
        detailQuery.refetch();
        toast.error("Giá vừa thay đổi, đã tải lại. Kiểm tra rồi bấm tạo lại.");
      } else if (contactErrorFromApi(err)) {
        toast.error(
          "Số WhatsApp không hợp lệ (nhập kèm mã quốc gia, VD +44…).",
        );
      } else {
        toast.error(getErrorMessage(err, "Không thể tạo vé."));
      }
    } finally {
      setSaving(false);
    }
  }

  const loadError =
    routesQuery.isError || tripsQuery.isError || detailQuery.isError;

  return (
    <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col" noValidate>
      <DialogBody className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-[1fr_1fr_6rem]">
          <Field label="Số WhatsApp" htmlFor="qt-phone">
            <Input
              id="qt-phone"
              type="tel"
              autoFocus
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+44 7911 123456"
            />
          </Field>
          <Field label="Tên khách" htmlFor="qt-name">
            <Input
              id="qt-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          <Field label="Số vé" htmlFor="qt-quantity">
            <Input
              id="qt-quantity"
              inputMode="numeric"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
          </Field>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Tuyến">
            <SearchableSelect
              label="Tuyến"
              value={routeId}
              onChange={setRouteId}
              placeholder={routesQuery.isLoading ? "Đang tải…" : "Chọn tuyến"}
              options={(routesQuery.data ?? []).map((r) => ({
                value: String(r.id),
                label: r.name,
              }))}
            />
          </Field>
          <Field label="Ngày đi">
            <DatePicker value={date} onChange={setDate} />
          </Field>
        </div>

        {route && date ? (
          <Field label="Chuyến xe">
            {tripsQuery.isLoading ? (
              <p className="flex items-center gap-2 text-sm text-admin-muted">
                <Loader2 className="size-3.5 animate-spin" /> Đang tải chuyến…
              </p>
            ) : trips.length ? (
              <div className="grid max-h-56 gap-1.5 overflow-y-auto sm:grid-cols-2">
                {trips.map((t) => {
                  const full = isFull(t);
                  return (
                    <button
                      key={t.trip_id}
                      type="button"
                      disabled={full}
                      aria-pressed={t.trip_id === tripId}
                      onClick={() => setTripId(t.trip_id)}
                      className={cn(
                        "flex items-center gap-3 rounded-admin-md border px-3 py-2 text-left text-sm disabled:cursor-not-allowed disabled:opacity-50",
                        t.trip_id === tripId
                          ? "border-admin-primary bg-admin-primary-soft"
                          : "border-admin-border hover:bg-admin-surface-hover",
                      )}
                    >
                      <span className="text-base font-semibold tabular-nums text-admin-ink">
                        {t.start_time.slice(0, 5)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-admin-ink">
                          {busTypeLabel(t.bus_name)}
                        </span>
                        <span className="block text-xs text-admin-muted">
                          {currency.format(t.effective_price ?? t.price)}đ ·{" "}
                          <span
                            className={cn(
                              t.is_blocked && "font-semibold text-admin-warn",
                            )}
                          >
                            {seatsLabel(t)}
                          </span>
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : tripsQuery.isSuccess ? (
              <p className="text-sm text-admin-muted">
                Tuyến này chưa có chuyến nào.
              </p>
            ) : null}
          </Field>
        ) : null}

        <ExtraTicketsField
          options={mixable}
          counts={extraCounts}
          onChange={setExtraCounts}
        />

        {detail ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Điểm đón">
              <SearchableSelect
                label="Điểm đón"
                value={pickup}
                onChange={setPickup}
                placeholder="Chọn điểm đón"
                options={pickups}
              />
            </Field>
            <Field label="Điểm trả">
              <SearchableSelect
                label="Điểm trả"
                value={dropoff}
                onChange={setDropoff}
                placeholder="Chọn điểm trả"
                options={dropoffs}
              />
            </Field>
            {pickup === HOTEL ? (
              <Field
                label="Tên / địa chỉ khách sạn"
                htmlFor="qt-hotel"
                className="sm:col-span-2"
              >
                <Input
                  id="qt-hotel"
                  value={hotel}
                  onChange={(e) => setHotel(e.target.value)}
                />
              </Field>
            ) : null}
          </div>
        ) : null}

        {loadError ? (
          <p className="text-sm text-admin-danger">
            Không tải được dữ liệu chuyến xe.{" "}
            <button
              type="button"
              className="font-semibold underline"
              onClick={() =>
                [routesQuery, tripsQuery, detailQuery]
                  .filter((q) => q.isError)
                  .forEach((q) => q.refetch())
              }
            >
              Thử lại
            </button>
          </p>
        ) : null}

        <Field label="Thanh toán">
          <Segmented
            className="grid-cols-2 sm:grid-cols-4"
            value={paidVia}
            onChange={setPaidVia}
            options={[
              { value: "unpaid", label: "Chưa thu" },
              { value: "bank_transfer", label: "Đã chuyển khoản" },
              { value: "cash", label: "Đã thu tiền mặt" },
              { value: "partner_office", label: "Thu hộ" },
            ]}
          />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          {paidVia !== "unpaid" ? (
            <>
              <Field label="Số tiền thực thu (đ)" htmlFor="qt-amount">
                <Input
                  id="qt-amount"
                  inputMode="numeric"
                  value={currency.format(amount)}
                  onChange={(e) => setAmount(digitsOnly(e.target.value))}
                  className="text-right font-semibold tabular-nums"
                />
              </Field>
              <Field label="Ghi chú thu tiền" htmlFor="qt-payment-note">
                <Input
                  id="qt-payment-note"
                  maxLength={255}
                  value={paymentNote}
                  onChange={(e) => setPaymentNote(e.target.value)}
                  placeholder={
                    paidVia === "partner_office" ? "VD: VP Sa Pa thu hộ" : ""
                  }
                />
              </Field>
            </>
          ) : null}
          <Field
            label="Ghi chú trên vé"
            htmlFor="qt-notes"
            className="sm:col-span-2"
          >
            <Input
              id="qt-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </Field>
        </div>
      </DialogBody>
      <DialogFooter>
        {total != null ? (
          <p className="mr-auto self-center text-sm text-admin-muted">
            Tổng{" "}
            <strong className="text-admin-ink">
              {currency.format(total)}đ
            </strong>
          </p>
        ) : null}
        <Button type="button" variant="outline" size="sm" onClick={onClose}>
          Hủy
        </Button>
        <Button type="submit" size="sm" disabled={saving}>
          <Ticket className="size-3.5" />
          {saving ? "Đang tạo…" : "Tạo & xuất vé"}
        </Button>
      </DialogFooter>
      {dialog}
    </form>
  );
}

export function QuickTicketDialog({ open, onOpenChange, onCreated }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle>Vé nhanh cho khách WhatsApp</DialogTitle>
        </DialogHeader>
        {/* Unmounted when closed, so every ticket starts from an empty form. */}
        <QuickTicketForm
          onClose={() => onOpenChange(false)}
          onCreated={onCreated}
        />
      </DialogContent>
    </Dialog>
  );
}
