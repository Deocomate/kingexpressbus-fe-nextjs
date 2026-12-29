"use client";

/**
 * The e-ticket sent to customers, one column per leg, with a QR code leading to
 * the public ticket check page. Inline styles only: it is exported as an image,
 * see use-ticket.js.
 */
import { useLayoutEffect, useRef, useState } from "react";
import { getSiteUrl } from "@/lib/seo/site-url";
import { phoneDigits } from "@/utils/contact-numbers";
import { placeUrl, stopPlace } from "@/utils/stop-map";
import { bookingStops } from "@/views/admin/bookings/booking-table-cells";
import { readableDate } from "@/views/admin/bookings/ticket-message";
import { TicketQr } from "@/views/admin/bookings/ticket-qr";

const COMPANY = {
  name: "KING EXPRESS BUS",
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
    // Usually 30 minutes before departure; the server decides (pickup_time.py).
    pickupTime: String(
      booking.pickup_time ?? booking.trip_start_time ?? "",
    ).slice(0, 5),
    departureTime: String(booking.trip_start_time ?? "").slice(0, 5),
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

/** Width of one leg, in px. */
export const TICKET_WIDTH = 400;

const NAVY = "#1e1656";
const YELLOW = "#fdc71a";
const INK = "#17132f";
const MUTED = "#625e78";
const LINE = "#dcdae6";
// System fonts only: web fonts are not embedded in the exported image.
const FONT = 'Arial, "Helvetica Neue", Helvetica, Roboto, sans-serif';
const PAD = 22;

/** One line that shrinks when the text is wider than the ticket. */
function OneLine({ children }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const line = ref.current;
    line.style.fontSize = "";
    const room = line.parentElement.clientWidth;
    if (line.offsetWidth > room) {
      line.style.fontSize = `${Math.floor((room / line.offsetWidth) * 100)}%`;
    }
  }, [children]);
  return (
    <span ref={ref} style={{ display: "inline-block", whiteSpace: "nowrap" }}>
      {children}
    </span>
  );
}

function Crown() {
  return (
    <svg width="42" height="32" viewBox="0 0 42 32" aria-hidden="true" style={{ display: "block", flex: "none" }}>
      <path d="M3 10l8 7 10-14 10 14 8-7-4 15H7z" fill={YELLOW} />
      <rect x="7" y="27" width="28" height="3" fill={YELLOW} />
      <circle cx="3" cy="8" r="2.5" fill={YELLOW} />
      <circle cx="21" cy="3" r="3" fill={YELLOW} />
      <circle cx="39" cy="8" r="2.5" fill={YELLOW} />
    </svg>
  );
}

function Fact({ label, children, style, valueStyle }) {
  return (
    <div style={{ minWidth: 0, flex: 1, ...style }}>
      <div style={{ fontSize: 12, lineHeight: "16px", color: MUTED }}>{label}</div>
      <div
        style={{
          marginTop: 2,
          fontSize: 16,
          lineHeight: "21px",
          fontWeight: 700,
          overflowWrap: "anywhere",
          ...valueStyle,
        }}
      >
        {children || "-"}
      </div>
    </div>
  );
}

const rowStyle = {
  display: "flex",
  gap: 16,
  padding: `12px ${PAD}px`,
  borderTop: `1px solid ${LINE}`,
};

function Leg({ leg, issued, contactLines }) {
  return (
    <div
      style={{
        boxSizing: "border-box",
        width: TICKET_WIDTH,
        display: "flex",
        flexDirection: "column",
        background: "#ffffff",
        border: `1px solid ${NAVY}`,
        color: INK,
        fontFamily: FONT,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 14,
          padding: `16px ${PAD}px`,
          background: NAVY,
          color: "#ffffff",
          borderBottom: `5px solid ${YELLOW}`,
        }}
      >
        <Crown />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 24, lineHeight: "28px", fontWeight: 700 }}>
            <OneLine>{COMPANY.name}</OneLine>
          </div>
          <div style={{ marginTop: 2, fontSize: 13, lineHeight: "17px" }}>
            E-ticket / Booking confirmation
          </div>
        </div>
      </div>

      <div
        style={{
          padding: `16px ${PAD}px 14px`,
          fontSize: 26,
          lineHeight: "32px",
          fontWeight: 700,
          color: NAVY,
        }}
      >
        <OneLine>{leg.route || "-"}</OneLine>
      </div>

      <div style={rowStyle}>
        <Fact label="Date" valueStyle={{ fontSize: 20, lineHeight: "26px" }}>
          {readableDate(leg.date)}
        </Fact>
        <Fact
          label="Pick-up time"
          valueStyle={{ fontSize: 20, lineHeight: "26px", color: "#c4161c" }}
        >
          {leg.pickupTime}
          {leg.departureTime && leg.departureTime !== leg.pickupTime ? (
            <span
              style={{
                display: "block",
                fontSize: 13,
                lineHeight: "17px",
                fontWeight: 400,
                color: INK,
              }}
            >
              Bus departs at {leg.departureTime}
            </span>
          ) : null}
        </Fact>
      </div>
      <div style={rowStyle}>
        <Fact label="From">{leg.from}</Fact>
        <Fact label="To">{leg.to}</Fact>
      </div>
      <div style={rowStyle}>
        <Fact label="Passenger">{leg.name}</Fact>
        <Fact label="Guests">
          {leg.guests}
          {leg.unit ? (
            <span style={{ display: "block", fontSize: 13, lineHeight: "17px", fontWeight: 400 }}>
              {leg.unit.replace(/^\[(.*)\]$/, "$1")}
            </span>
          ) : null}
        </Fact>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 16,
          // Lines up the two halves of a round trip when one has longer names.
          marginTop: "auto",
          padding: `14px ${PAD}px 14px ${PAD - 8}px`,
          borderTop: `2px dashed ${NAVY}`,
        }}
      >
        <TicketQr code={leg.code} size={138} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 12, lineHeight: "16px", color: MUTED }}>Booking code</div>
          <div style={{ fontSize: 24, lineHeight: "30px", fontWeight: 700, color: NAVY }}>
            <OneLine>{leg.code}</OneLine>
          </div>
          {leg.paymentNote ? (
            <div style={{ fontSize: 13, lineHeight: "17px", fontWeight: 700 }}>
              Payment: {leg.paymentNote}
            </div>
          ) : null}
          <div style={{ marginTop: 6, fontSize: 13, lineHeight: "18px" }}>
            Scan to check this ticket on our website
          </div>
          <div style={{ fontSize: 13, lineHeight: "18px", fontWeight: 700 }}>
            {new URL(getSiteUrl()).host}
          </div>
        </div>
      </div>

      <div
        style={{
          padding: `12px ${PAD}px 14px`,
          background: "#f3f2f8",
          fontSize: 12,
          lineHeight: "18px",
        }}
      >
        {contactLines.map((line) => (
          <div key={line} style={{ fontSize: 14, lineHeight: "20px", fontWeight: 700 }}>
            <OneLine>{line}</OneLine>
          </div>
        ))}
        {COMPANY.offices.map((office) => (
          <div key={office}>
            <OneLine>{office}</OneLine>
          </div>
        ))}
        <div style={{ marginTop: 6, color: MUTED }}>
          Please show this e-ticket at check-in. Issued {issued.time.slice(0, 5)},{" "}
          {readableDate(issued.date)}
        </div>
      </div>
    </div>
  );
}

/** All legs next to each other, sharing the middle border. */
export function TicketSheet({ ref, legs, issued, contactLines }) {
  return (
    <div
      ref={ref}
      style={{
        display: "flex",
        background: "white",
        width: "max-content",
        textAlign: "left",
      }}
    >
      {legs.map((leg, i) => (
        <div key={leg.id} style={{ display: "flex", marginLeft: i ? -1 : 0 }}>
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
