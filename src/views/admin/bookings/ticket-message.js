/** English thank-you message sent to the customer together with the ticket. */

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

/** "27/12/26" → "27 Dec 2026" (foreign customers misread dd/mm). */
export function readableDate(text) {
  const [, d, m, y] =
    /^(\d{1,2})\/(\d{1,2})\/(\d{2})$/.exec(text.trim()) ?? [];
  const month = MONTHS[Number(m) - 1];
  return month ? `${Number(d)} ${month} 20${y}` : text;
}

function legLines(leg) {
  const when = [leg.pickupTime, readableDate(leg.date)]
    .filter(Boolean)
    .join(", ");
  return [
    `🎫 Booking code: *${leg.code}*`,
    leg.route && `🚌 Route: ${leg.route}`,
    when && `⏰ Pick-up time: *${when}*`,
    leg.departureTime &&
      leg.departureTime !== leg.pickupTime &&
      `🕙 Bus departs at: ${leg.departureTime}`,
    leg.from && leg.from !== "-" && `📍 Pick-up point: *${leg.from}*`,
    leg.mapUrl?.trim() && `🗺️ Google Maps: ${leg.mapUrl.trim()}`,
  ]
    .filter(Boolean)
    .join("\n");
}

/**
 * @param {{customerName?: string, legs: object[], phone?: string|null}} input
 *   `legs` are the ticket columns, so edits on the ticket show up here too.
 *   *text* is bold in WhatsApp.
 */
export function ticketMessage({ customerName, legs, phone }) {
  const several = legs.length > 1;
  return [
    `Hello ${customerName?.trim() || "there"},`,
    `Thank you for booking with *King Express Bus*! Here ${several ? "are your e-tickets" : "is your e-ticket"}:`,
    ...legs.map(legLines),
    `Please be at the pick-up point *on time* and show your e-ticket at check-in.`,
    `If you have any problem, please contact us right away: reply here${phone ? ` or call ${phone}` : ""}.`,
    `We wish you a pleasant and enjoyable trip! 🌟`,
  ].join("\n\n");
}
