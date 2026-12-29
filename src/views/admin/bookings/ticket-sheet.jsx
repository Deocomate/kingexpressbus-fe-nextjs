"use client";

/**
 * The paper-style "Booking confirmation" e-ticket (same layout as the
 * Excel/Gmail template), one column per leg. Inline styles only: it is
 * exported as an image, see use-ticket.js.
 */
import { useLayoutEffect, useRef, useState } from "react";
import { phoneDigits } from "@/utils/contact-numbers";
import { placeUrl, stopPlace } from "@/utils/stop-map";
import { bookingStops } from "@/views/admin/bookings/booking-table-cells";

const COMPANY = {
  name: "SAPA KING EXPRESS BUS",
  offices: [
    "Office in Ha Noi: 19 Hang Thiec - Hoan Kiem",
    "Bus station in Sapa: Opposite 468 Dien Bien Phu",
  ],
};

/**
 * Contact lines from the website profile, one per distinct number:
 * "Hotline/ Zalo/ WhatsApp: X" when they match, separate lines when not.
 */
export function contactLinesFrom(profile) {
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
    .trim()
    .replace(/^doi dien /i, "Opposite ");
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

export function legFromBooking(booking) {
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

/** "Ticket issued date" as printed; `value`: when, now by default. */
export function issuedStamp(value) {
  const d = value ? new Date(value) : new Date();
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

/** One line that shrinks when the phone's serif font is wider than Times. */
function OneLine({ children }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const line = ref.current;
    line.style.fontSize = "";
    const room = line.parentElement.clientWidth - 8;
    if (line.offsetWidth > room) {
      line.style.fontSize = `${Math.floor((room / line.offsetWidth) * 100)}%`;
    }
  }, [children]);
  return (
    <span ref={ref} style={{ display: "inline-block" }}>
      {children}
    </span>
  );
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
            <OneLine>{COMPANY.name}</OneLine>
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
              <OneLine>{office}</OneLine>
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
              <OneLine>{line}</OneLine>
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
            <OneLine>{leg.route}</OneLine>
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

/** All legs next to each other, sharing the middle border as in the template. */
export function TicketSheet({ ref, legs, issued, contactLines }) {
  return (
    <div
      ref={ref}
      style={{
        display: "flex",
        background: "white",
        width: "max-content",
        // Collapsed borders stick out by half their width.
        padding: "2px",
        textAlign: "left",
      }}
    >
      {legs.map((leg, i) => (
        <div key={leg.id} style={i ? { marginLeft: "-1.34px" } : null}>
          <Leg leg={leg} issued={issued} contactLines={contactLines} />
        </div>
      ))}
    </div>
  );
}

/**
 * Scales its content to the width it gets, so a ticket is never cut off.
 * `maxHeight`: also fit this height (px).
 */
export function FitWidth({ children, maxHeight = Infinity, maxScale = 1 }) {
  const boxRef = useRef(null);
  const paperRef = useRef(null);
  const [fit, setFit] = useState(null);

  useLayoutEffect(() => {
    const box = boxRef.current;
    const paper = paperRef.current;
    function measure() {
      const width = paper.offsetWidth;
      const height = paper.offsetHeight;
      if (!width || !box.clientWidth) return;
      const scale = Math.min(
        maxScale,
        box.clientWidth / width,
        maxHeight / height,
      );
      setFit({ scale, width: width * scale, height: height * scale });
    }
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    observer.observe(paper);
    measure();
    return () => observer.disconnect();
  }, [maxHeight, maxScale]);

  return (
    <div ref={boxRef} className="w-full">
      <div
        className="mx-auto overflow-hidden"
        style={fit ? { width: fit.width, height: fit.height } : undefined}
      >
        <div
          ref={paperRef}
          className="w-max"
          style={{
            transform: fit ? `scale(${fit.scale})` : undefined,
            transformOrigin: "0 0",
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
