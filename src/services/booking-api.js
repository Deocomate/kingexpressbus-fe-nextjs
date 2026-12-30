import { withRouteCover } from "@/utils/place-covers";
import { apiFetch } from "@/services/api-base";

/**
 * @typedef {Object} Booking
 * @property {number} id
 * @property {string} booking_code
 * @property {number} trip_id
 * @property {string} booking_date
 * @property {string} customer_name
 * @property {string|null} customer_email
 * @property {string} customer_phone
 * @property {number|null} pickup_stop_id
 * @property {number} dropoff_stop_id
 * @property {number} quantity
 * @property {number} base_unit_price
 * @property {number} global_surcharge_unit
 * @property {number} route_surcharge_unit
 * @property {number} final_unit_price
 * @property {number} total_surcharge_amount
 * @property {number} total_price
 * @property {string|null} surcharge_reason_snapshot
 * @property {string} status
 * @property {string|null} confirmed_at
 * @property {string} payment_method
 * @property {string} payment_status
 * @property {string|null} payment_transaction_id
 * @property {string|null} notes
 * @property {string|null} success_url
 */

/**
 * @typedef {Object} PriceBreakdown
 * @property {string} travel_date
 * @property {number} base_unit_price
 * @property {number} global_surcharge_unit
 * @property {number} route_surcharge_unit
 * @property {number} total_surcharge_unit
 * @property {number} final_unit_price
 * @property {boolean} has_surcharge
 * @property {string[]} surcharge_reasons
 * @property {string|null} surcharge_reason_snapshot
 */

/**
 * @typedef {PriceBreakdown & {quantity: number, server_total: number, total_surcharge_amount: number}} PriceChangedBreakdown
 */

/**
 * @typedef {Object} PriceChangedBody
 * @property {"price_changed"} error
 * @property {number} submitted_total
 * @property {PriceChangedBreakdown} breakdown
 */

/**
 * @typedef {Object} TripStop
 * @property {number} route_stop_id
 * @property {number} stop_id
 * @property {string} name
 * @property {string|null} address
 * @property {"pickup"|"dropoff"|"both"} stop_type
 * @property {number} priority
 */

/**
 * Bank-transfer instructions (SePay VietQR) for a confirmed online booking.
 * @typedef {Object} SepayCheckoutOut
 * @property {string} booking_code
 * @property {number} amount
 * @property {string} bank_name
 * @property {string} account_number
 * @property {string|null} account_name
 * @property {string} transfer_content
 * @property {string} qr_url
 */

/**
 * @typedef {Object} SepayAlreadyPaid
 * @property {true} already_paid
 * @property {string} success_url
 */

/**
 * @typedef {Object} SepayReturnOut
 * @property {string} booking_code
 * @property {string} payment_status
 * @property {string|null} success_url  null until the booking is paid
 */

export function listProvinces() {
  return apiFetch("/public/provinces", {
    revalidate: 300
  });
}

/** Route pickup/dropoff stops grouped by province (contact office directory). */
export function listOffices() {
  return apiFetch("/public/offices", {
    revalidate: 300
  });
}
/** Running bus types with their photos from the admin. */
export function listBuses() {
  return apiFetch("/public/buses", {
    revalidate: 60
  });
}
export async function listRoutes(params) {
  const qs = new URLSearchParams();
  if (params?.originProvinceId) qs.set("origin_province_id", String(params.originProvinceId));
  if (params?.destinationProvinceId) qs.set("destination_province_id", String(params.destinationProvinceId));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  const routes = await apiFetch(`/public/routes${suffix}`, {
    revalidate: 60
  });
  return routes.map(withRouteCover);
}
export async function getRouteBySlug(slug) {
  const route = await apiFetch(`/public/routes/${encodeURIComponent(slug)}`, {
    revalidate: 60
  });
  return withRouteCover(route);
}
export function searchTrips(params) {
  const qs = new URLSearchParams({
    origin_province_id: String(params.originProvinceId),
    destination_province_id: String(params.destinationProvinceId),
    date: params.date
  });
  return apiFetch(`/public/trips/search?${qs.toString()}`, {
    revalidate: 30
  });
}
export function getTripDetail(tripId, date) {
  return apiFetch(`/public/trips/${tripId}?date=${encodeURIComponent(date)}`, {
    revalidate: 30
  });
}
export function createBooking(body) {
  return apiFetch("/bookings", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  });
}
export function getSignedBooking(bookingId, expires, signature) {
  const qs = new URLSearchParams({
    expires,
    signature
  });
  return apiFetch(`/bookings/${bookingId}?${qs.toString()}`);
}
/** Public check of a ticket code: trip and status, no contact details. */
export function checkTicket(code) {
  return apiFetch(`/bookings/ticket/${encodeURIComponent(code)}`);
}
export function getPaymentStatus(code) {
  return apiFetch(`/payments/status/${encodeURIComponent(code)}`);
}
/** @param {string} code @returns {Promise<SepayCheckoutOut | SepayAlreadyPaid>} */
export function getSepayCheckout(code) {
  return apiFetch(`/payments/sepay/checkout/${encodeURIComponent(code)}`);
}
/** @param {string} code @returns {Promise<SepayReturnOut>} */
export function getSepayReturn(code) {
  return apiFetch(`/payments/sepay/return/${encodeURIComponent(code)}`);
}
export function listMyBookings() {
  return apiFetch("/bookings/mine", {
    credentials: "include"
  });
}