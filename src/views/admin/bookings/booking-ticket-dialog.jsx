"use client";

/**
 * "Xuất vé": the paper-style "Booking confirmation" e-ticket the office sends
 * customers (same layout as the Excel/Gmail template), exported as a PNG.
 * One column per leg — pick the return booking to get the two-column
 * round-trip ticket. Every field is prefilled and editable before export.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toPng } from "html-to-image";
import {
  ClipboardCopy,
  Download,
  ExternalLink,
  MapPin,
  MessageSquareText,
} from "lucide-react";
import { toast } from "sonner";
import { fetchPaginated } from "@/services/admin-api";
import { apiFetch } from "@/services/api-base";
import { phoneDigits } from "@/utils/contact-numbers";
import { placeUrl, stopPlace } from "@/utils/stop-map";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { bookingStops } from "@/views/admin/bookings/booking-table-cells";
import { ticketMessage } from "@/views/admin/bookings/ticket-message";

const COMPANY = {
  name: "SAPA KING EXPRESS BUS",
  offices: [
    "Office in Ha Noi: 19 Hang Thiec - Hoan Kiem",
    "Office in Sapa: 458 Dien Bien Phu - Sapa",
  ],
};

/**
 * Contact lines from the website profile, one per distinct number:
 * "Hotline/ Zalo/ WhatsApp: X" when they match, separate lines when not.
 */
function contactLinesFrom(profile) {
  const zalo = profile?.zalo_url?.match(/zalo\.me\/(\+?\d+)/)?.[1];
  const groups = new Map();
  for (const [label, number] of [
    ["Hotline", profile?.hotline],
    ["Zalo", zalo],
    ["WhatsApp", profile?.whatsapp ?? profile?.whatsapp_2],
  ]) {
    const key = phoneDigits(number);
    if (!key) continue;
    if (!groups.has(key)) groups.set(key, { labels: [], number });
    groups.get(key).labels.push(label);
  }
  return [...groups.values()].map(
    ({ labels, number }) => `${labels.join("/ ")}: ${number}`,
  );
}

const BORDER = "1pt solid rgb(248,203,173)";
const FONT = '"Times New Roman", Times, serif';

/** "Hà Nội" → "Hanoi", "Hàng Thiếc" → "Hang Thiec" (the ticket is in English). */
function plain(text) {
  if (!text) return "";
  const s = String(text)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .trim();
  if (/^ha noi$/i.test(s)) return "Hanoi";
  if (/^sa pa$/i.test(s)) return "Sapa";
  return s;
}

function pad(n) {
  return String(n).padStart(2, "0");
}

/** Cabin đôi: 1 ticket = 1 cabin for 2 guests. */
function guestsFor(booking) {
  const extras = booking.extra_tickets ?? [];
  if (extras.length) {
    // Only cabins can be mixed: "[2 DBL + 1 SGL Cabin]".
    let guests = 0;
    const parts = [booking, ...extras].map((t) => {
      const double = /double|đôi|doi/i.test(t.bus_name ?? "");
      guests += t.quantity * (double ? 2 : 1);
      return `${t.quantity} ${double ? "DBL" : "SGL"}`;
    });
    return { guests: String(guests), unit: `[${parts.join(" + ")} Cabin]` };
  }
  const q = Number(booking.quantity) || 1;
  const bus = booking.bus_name ?? "";
  if (/cabin.*(double|đôi|doi)/i.test(bus)) {
    return { guests: String(q * 2), unit: `[${q} Cabin DBL]` };
  }
  if (/cabin/i.test(bus))
    return { guests: String(q), unit: `[${q} Cabin SGL]` };
  if (/sleeper|giường|giuong/i.test(bus)) {
    return { guests: String(q), unit: `[${q} Sleeper]` };
  }
  return { guests: String(q), unit: "" };
}

/**
 * Google Maps link of the pickup stop. Empty for a hotel pickup, and for a stop
 * whose pin is only roughly right: a wrong pin makes the customer miss the bus.
 */
function pickupMapUrl(booking) {
  const place = stopPlace({
    name: booking.pickup_stop_name,
    map_url: booking.pickup_map_url,
  });
  if (!place || (place.approx && !place.url)) return "";
  return placeUrl(place);
}

function legFromBooking(booking) {
  const [y, m, d] = String(booking.booking_date ?? "").split("-");
  const { pickup, dropoff } = bookingStops(booking);
  const { guests, unit } = guestsFor(booking);
  return {
    id: booking.id,
    route:
      booking.route_from && booking.route_to
        ? `${plain(booking.route_from)} - ${plain(booking.route_to)}`
        : plain(booking.route_name),
    code: booking.booking_code,
    date: d ? `${d}/${m}/${y.slice(2)}` : "",
    pickupTime: booking.trip_start_time
      ? String(booking.trip_start_time).slice(0, 5)
      : "",
    from: plain(pickup?.replace(/^KS: /, "")) || "-",
    to: plain(dropoff) || "-",
    name: [booking.customer_name, booking.customer_phone]
      .filter(Boolean)
      .join(" "),
    guests,
    unit,
    paymentNote: "",
    mapUrl: pickupMapUrl(booking),
    hotelPickup: booking.pickup_stop_id == null,
    sortKey: `${booking.booking_date} ${booking.trip_start_time ?? ""}`,
  };
}

function nowStamp() {
  const d = new Date();
  return {
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`,
    date: `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${String(d.getFullYear()).slice(2)}`,
  };
}

/* ---------- the ticket (inline styles: exported as an image) ---------- */

const cellBase = {
  fontFamily: FONT,
  color: "black",
  fontSize: "11pt",
  padding: "1px",
  verticalAlign: "middle",
  whiteSpace: "nowrap",
};

/** Borders for a column: left edge always, right edge always, plus top/bottom. */
function edge(top, bottom) {
  return {
    borderLeft: BORDER,
    borderRight: BORDER,
    borderTop: top ? BORDER : "none",
    borderBottom: bottom ? BORDER : "none",
  };
}

function Leg({ leg, issued, contactLines }) {
  const label = { ...cellBase, paddingLeft: "12px" };
  return (
    <table
      style={{
        borderCollapse: "collapse",
        width: "372px",
        tableLayout: "fixed",
        background: "white",
      }}
    >
      <colgroup>
        {Array.from({ length: 6 }).map((_, i) => (
          <col key={i} style={{ width: "62px" }} />
        ))}
      </colgroup>
      <tbody>
        <tr style={{ height: "33.6pt" }}>
          <td
            colSpan={6}
            style={{
              ...cellBase,
              ...edge(true, false),
              fontSize: "20pt",
              fontWeight: 700,
              textAlign: "center",
              verticalAlign: "bottom",
            }}
          >
            {COMPANY.name}
          </td>
        </tr>
        {COMPANY.offices.map((office) => (
          <tr key={office} style={{ height: "22.95pt" }}>
            <td
              colSpan={6}
              style={{
                ...cellBase,
                ...edge(false, false),
                fontSize: "12pt",
                fontWeight: 700,
                textAlign: "center",
                verticalAlign: "bottom",
              }}
            >
              {office}
            </td>
          </tr>
        ))}
        {contactLines.map((line, i) => (
          <tr key={line} style={{ height: "22.95pt" }}>
            <td
              colSpan={6}
              style={{
                ...cellBase,
                ...edge(false, i === contactLines.length - 1),
                color: "red",
                fontSize: "12pt",
                fontWeight: 700,
                textAlign: "center",
                verticalAlign: "bottom",
              }}
            >
              {line}
            </td>
          </tr>
        ))}
        <tr style={{ height: "42pt" }}>
          <td
            colSpan={6}
            style={{
              ...cellBase,
              ...edge(true, false),
              fontSize: "18pt",
              fontWeight: 700,
              textAlign: "center",
            }}
          >
            Booking confirmation
          </td>
        </tr>
        <tr style={{ height: "22.95pt" }}>
          <td
            colSpan={6}
            style={{
              ...cellBase,
              ...edge(false, false),
              fontSize: "16pt",
              fontWeight: 700,
              textAlign: "center",
            }}
          >
            {leg.route}
          </td>
        </tr>
        <tr style={{ height: "24pt" }}>
          <td
            colSpan={3}
            style={{
              ...cellBase,
              borderLeft: BORDER,
              fontWeight: 700,
              textAlign: "right",
            }}
          >
            Code:
          </td>
          <td
            colSpan={3}
            style={{
              ...cellBase,
              borderRight: BORDER,
              fontWeight: 700,
              paddingLeft: "4px",
            }}
          >
            {leg.code}
          </td>
        </tr>
        <Row label="Date:" value={leg.date} labelStyle={label} />
        <Row
          label="Pick up time:"
          value={leg.pickupTime}
          labelStyle={label}
          valueStyle={{ color: "red", fontWeight: 700 }}
        />
        <Row label="From:" value={leg.from} labelStyle={label} wrap />
        <Row label="To:" value={leg.to} labelStyle={label} wrap />
        <Row
          label="Name:"
          value={leg.name}
          labelStyle={label}
          height="28.2pt"
          wrap
        />
        <tr style={{ height: "24pt" }}>
          <td colSpan={2} style={{ ...label, borderLeft: BORDER }}>
            No. of guests:
          </td>
          <td style={cellBase}>{leg.guests}</td>
          <td colSpan={3} style={{ ...cellBase, borderRight: BORDER }}>
            {leg.unit ? `\u00a0${leg.unit}` : ""}
          </td>
        </tr>
        <tr style={{ height: "24pt" }}>
          <td
            colSpan={2}
            style={{ ...label, borderLeft: BORDER, borderBottom: BORDER }}
          >
            Payment code:
          </td>
          <td
            colSpan={4}
            style={{ ...cellBase, borderRight: BORDER, borderBottom: BORDER }}
          >
            {[leg.paymentNote, leg.code].filter(Boolean).join("\u00a0 ")}
          </td>
        </tr>
        <tr style={{ height: "24pt" }}>
          <td
            colSpan={6}
            style={{
              ...cellBase,
              ...edge(true, false),
              fontSize: "10pt",
              fontStyle: "italic",
              textAlign: "center",
            }}
          >
            This is your e-ticket. Please show at check-in.
          </td>
        </tr>
        <tr style={{ height: "24pt" }}>
          <td
            colSpan={3}
            style={{
              ...cellBase,
              borderLeft: BORDER,
              borderBottom: BORDER,
              fontSize: "10pt",
              textAlign: "right",
            }}
          >
            Ticket issued date:
          </td>
          <td
            style={{
              ...cellBase,
              borderBottom: BORDER,
              fontSize: "10pt",
              textAlign: "center",
            }}
          >
            {issued.time}
          </td>
          <td style={{ ...cellBase, borderBottom: BORDER, fontSize: "10pt" }}>
            {issued.date}
          </td>
          <td
            style={{ ...cellBase, borderRight: BORDER, borderBottom: BORDER }}
          />
        </tr>
      </tbody>
    </table>
  );
}

function Row({ label, value, labelStyle, valueStyle, height = "24pt", wrap }) {
  return (
    <tr style={{ height }}>
      <td colSpan={2} style={{ ...labelStyle, borderLeft: BORDER }}>
        {label}
      </td>
      <td
        colSpan={4}
        style={{
          ...cellBase,
          borderRight: BORDER,
          ...(wrap ? { whiteSpace: "normal" } : null),
          ...valueStyle,
        }}
      >
        {value}
      </td>
    </tr>
  );
}

/* ---------- editor ---------- */

const FIELDS = [
  ["route", "Tuyến (tiêu đề)"],
  ["date", "Ngày (dd/mm/yy)"],
  ["pickupTime", "Giờ đón"],
  ["from", "Đón (From)"],
  ["to", "Trả (To)"],
  ["name", "Tên + SĐT"],
  ["guests", "Số khách"],
  ["unit", "Loại chỗ, VD [2 Cabin DBL]"],
  ["paymentNote", "Ghi chú trước mã (Payment code)"],
];

function LegEditor({ title, leg, onChange }) {
  return (
    <fieldset className="space-y-2 rounded-admin border border-admin-border p-3">
      <legend className="px-1 text-xs font-semibold uppercase text-admin-muted">
        {title}
      </legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {FIELDS.map(([key, text]) => (
          <div
            key={key}
            className={
              key === "from" || key === "name"
                ? "col-span-2 space-y-1"
                : "space-y-1"
            }
          >
            <Label className="text-xs">{text}</Label>
            <Input
              value={leg[key]}
              onChange={(e) => onChange({ ...leg, [key]: e.target.value })}
              className="h-8 text-sm"
            />
          </div>
        ))}
      </div>
    </fieldset>
  );
}

function MapLinkField({ leg, several, onChange, onCopy }) {
  const id = `map-link-${leg.id}`;
  const url = leg.mapUrl.trim();
  const valid = /^https?:\/\/\S+$/.test(url);
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>
        Link Google Maps điểm đón{several ? ` · ${leg.route}` : ""}
      </Label>
      <div className="flex flex-wrap gap-2">
        <Input
          id={id}
          type="url"
          value={leg.mapUrl}
          onChange={(e) => onChange({ ...leg, mapUrl: e.target.value })}
          placeholder="Dán link Google Maps"
          className="min-w-52 flex-1"
        />
        <Button
          type="button"
          variant="outline"
          disabled={!valid}
          onClick={() => window.open(url, "_blank", "noopener")}
        >
          <ExternalLink className="size-4" />
          Mở xem
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={!valid}
          onClick={() => onCopy(url)}
        >
          <MapPin className="size-4" />
          Copy link
        </Button>
      </div>
      {url ? null : (
        <p className="text-xs text-admin-warn">
          {leg.hotelPickup
            ? "Khách được đón tại khách sạn nên tin nhắn không kèm link bản đồ."
            : "Điểm đón này chưa có link chính xác nên tin nhắn không kèm bản đồ. Dán link vào đây, hoặc lưu sẵn trong mục Địa điểm."}
        </p>
      )}
    </div>
  );
}

export function BookingTicketDialog({ booking, open, onOpenChange }) {
  const ticketRef = useRef(null);
  const [legs, setLegs] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [otherId, setOtherId] = useState("");
  const [issued, setIssued] = useState(nowStamp);
  const [busy, setBusy] = useState(false);
  // null: the template, kept in step with the ticket fields.
  const [editedMessage, setEditedMessage] = useState(null);
  const profileQuery = useQuery({
    queryKey: ["public-web-profile"],
    queryFn: () => apiFetch("/public/web-profile"),
    enabled: open,
  });
  const contactLines = contactLinesFrom(profileQuery.data);
  // Never export a ticket before its contact numbers are on it.
  const exportDisabled = busy || !profileQuery.data;
  const message =
    editedMessage ??
    ticketMessage({
      customerName: booking?.customer_name,
      legs,
      phone: profileQuery.data?.hotline || profileQuery.data?.whatsapp,
    });

  // Fresh form each time the dialog opens; look for the customer's other
  // bookings (same phone) to offer as the return leg.
  useEffect(() => {
    if (!open || !booking) return;
    setLegs([legFromBooking(booking)]);
    setIssued(nowStamp());
    setOtherId("");
    setEditedMessage(null);
    setCandidates([]);
    if (!booking.customer_phone) return;
    let alive = true;
    fetchPaginated("/admin/bookings", {
      page: 1,
      page_size: 20,
      q: booking.customer_phone,
    })
      .then((res) => {
        if (!alive) return;
        const others = (res.items ?? []).filter(
          (b) => b.id !== booking.id && b.status !== "cancelled",
        );
        setCandidates(others);
        // Return trip = the reverse route, on or after this departure.
        const back = others.find(
          (b) =>
            b.route_from === booking.route_to &&
            b.route_to === booking.route_from,
        );
        if (back) pickOther(String(back.id), others);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per open
  }, [open, booking?.id]);

  function pickOther(id, list = candidates) {
    setOtherId(id);
    setEditedMessage(null);
    const main = legFromBooking(booking);
    const other = list.find((b) => String(b.id) === id);
    const next = other ? [main, legFromBooking(other)] : [main];
    next.sort((a, b) => a.sortKey.localeCompare(b.sortKey));
    setLegs(next);
  }

  const fileName = useMemo(() => {
    const code = legs[0]?.code ?? "ve";
    return `ve-${code}.png`;
  }, [legs]);

  async function render() {
    return toPng(ticketRef.current, {
      pixelRatio: 2,
      backgroundColor: "#ffffff",
      skipFonts: true,
      cacheBust: true,
    });
  }

  async function download() {
    setBusy(true);
    try {
      const url = await render();
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      a.click();
      toast.success("Đã tải ảnh vé");
    } catch {
      toast.error("Không tạo được ảnh vé.");
    } finally {
      setBusy(false);
    }
  }

  async function copyImage() {
    setBusy(true);
    try {
      const url = await render();
      const blob = await (await fetch(url)).blob();
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": blob }),
      ]);
      toast.success("Đã copy ảnh vé — dán (Ctrl+V) vào Zalo / Gmail");
    } catch {
      toast.error("Trình duyệt không cho copy ảnh, hãy dùng Tải ảnh.");
    } finally {
      setBusy(false);
    }
  }

  async function copyText(text, done) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(done);
    } catch {
      toast.error("Không thể sao chép.");
    }
  }

  if (!booking) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="xl" className="max-w-[1180px]">
        <DialogHeader>
          <DialogTitle>Xuất vé · {booking.booking_code}</DialogTitle>
        </DialogHeader>
        <DialogBody className="space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-64 flex-1 space-y-1">
              <Label className="text-xs">Vé chiều còn lại (khứ hồi)</Label>
              <select
                value={otherId}
                onChange={(e) => pickOther(e.target.value)}
                className="h-9 w-full rounded-admin border border-admin-border bg-admin-surface px-2 text-sm"
              >
                <option value="">
                  {candidates.length
                    ? "Không — chỉ 1 chiều"
                    : "Không thấy vé khác cùng SĐT — chỉ 1 chiều"}
                </option>
                {candidates.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.booking_code} · {b.route_from ?? b.route_name} →{" "}
                    {b.route_to ?? ""} · {b.booking_date}
                  </option>
                ))}
              </select>
            </div>
            <Button
              type="button"
              variant="outline"
              disabled={exportDisabled}
              onClick={copyImage}
            >
              <ClipboardCopy className="size-4" />
              Copy ảnh
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={exportDisabled}
              onClick={() =>
                copyText(message, "Đã copy tin nhắn — dán vào WhatsApp")
              }
            >
              <MessageSquareText className="size-4" />
              Copy tin nhắn
            </Button>
            <Button
              type="button"
              disabled={exportDisabled}
              onClick={download}
            >
              <Download className="size-4" />
              Tải ảnh PNG
            </Button>
          </div>

          {profileQuery.isError ? (
            <p className="text-sm text-red-600">
              Không tải được số hotline/WhatsApp để in lên vé.{" "}
              <button
                type="button"
                className="font-semibold underline"
                onClick={() => profileQuery.refetch()}
              >
                Thử lại
              </button>
            </p>
          ) : null}

          <div className="overflow-auto rounded-admin border border-admin-border bg-white p-3">
            <div className="mx-auto w-max">
              <div
                ref={ticketRef}
                style={{
                  display: "flex",
                  background: "white",
                  width: "max-content",
                }}
              >
                {legs.map((leg, i) => (
                  // Overlap the shared middle border, as in the template.
                  <div
                    key={leg.id}
                    style={i ? { marginLeft: "-1.34px" } : null}
                  >
                    <Leg
                      leg={leg}
                      issued={issued}
                      contactLines={contactLines}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {legs.map((leg, i) => (
            <MapLinkField
              key={leg.id}
              leg={leg}
              several={legs.length > 1}
              onChange={(next) =>
                setLegs(legs.map((l, j) => (j === i ? next : l)))
              }
              onCopy={(url) => copyText(url, "Đã copy link Google Maps")}
            />
          ))}

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="ticket-message">
                Tin nhắn gửi kèm vé (tiếng Anh)
              </Label>
              {editedMessage != null ? (
                <button
                  type="button"
                  className="text-xs font-semibold text-admin-primary underline"
                  onClick={() => setEditedMessage(null)}
                >
                  Dùng lại mẫu
                </button>
              ) : null}
            </div>
            <Textarea
              id="ticket-message"
              rows={12}
              value={message}
              onChange={(e) => setEditedMessage(e.target.value)}
            />
          </div>

          <p className="text-xs text-admin-muted">
            Sửa trực tiếp bên dưới (giờ đón, điểm đón, ghi chú…), ảnh vé cập
            nhật ngay.
          </p>
          <div
            className={
              legs.length > 1 ? "grid gap-3 md:grid-cols-2" : "grid gap-3"
            }
          >
            {legs.map((leg, i) => (
              <LegEditor
                key={leg.id}
                title={
                  legs.length > 1 ? `Cột ${i + 1} · ${leg.code}` : "Nội dung vé"
                }
                leg={leg}
                onChange={(next) =>
                  setLegs(legs.map((l, j) => (j === i ? next : l)))
                }
              />
            ))}
          </div>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
