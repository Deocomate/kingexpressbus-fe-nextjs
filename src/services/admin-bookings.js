// Admin booking helpers — shapes match `app/presentation/schemas/booking.py`
// (BookingOut, BookingActionOut, BookingCancelIn, BookingAdminUpdateIn).
// Named actions cover the UI (+ PATCH /payment for cash collection); PATCH
// /admin/bookings/{id}/status exists on BE
// but is unused here (confirm/complete/cancel are enough).
import { apiFetch } from "@/services/api-base";

/**
 * @typedef {Object} BookingActionResult
 * @property {string} message
 * @property {object|null} [booking] BookingOut when present; nullable per BookingActionOut
 */

const JSON_HEADERS = {
  "Content-Type": "application/json",
};

/** @param {{route_id?: number, date_from?: string, date_to?: string}} [filters] */
export function getBookingCounts(filters = {}) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== null && value !== "") {
      search.set(key, String(value));
    }
  }
  const qs = search.toString();
  return apiFetch(`/admin/bookings/counts${qs ? `?${qs}` : ""}`, {
    credentials: "include",
  });
}

export function adminCreateBooking(body) {
  return apiFetch("/admin/bookings", {
    method: "POST",
    headers: JSON_HEADERS,
    credentials: "include",
    body: JSON.stringify(body),
  });
}

export function adminUpdateBooking(id, body) {
  return apiFetch(`/admin/bookings/${id}`, {
    method: "PUT",
    headers: JSON_HEADERS,
    credentials: "include",
    body: JSON.stringify(body),
  });
}

/** @param {number} id @returns {Promise<BookingActionResult>} */
export function adminConfirmBooking(id) {
  return apiFetch(`/admin/bookings/${id}/confirm`, {
    method: "POST",
    credentials: "include",
  });
}

/** @param {number} id @returns {Promise<BookingActionResult>} */
export function adminCompleteBooking(id) {
  return apiFetch(`/admin/bookings/${id}/complete`, {
    method: "POST",
    credentials: "include",
  });
}

/** @param {number} id @param {string|null} [reason] @returns {Promise<BookingActionResult>} */
export function adminCancelBooking(id, reason) {
  return apiFetch(`/admin/bookings/${id}/cancel`, {
    method: "POST",
    headers: JSON_HEADERS,
    credentials: "include",
    body: JSON.stringify({
      reason: reason || null,
    }),
  });
}

/**
 * Record payment collection (BookingPaymentUpdateIn).
 * @param {number} id
 * @param {{payment_status: "paid"|"unpaid", paid_amount?: number|null, paid_via?: "cash"|"bank_transfer"|"partner_office"|null, payment_note?: string|null}} body
 * @returns {Promise<BookingActionResult>}
 */
export function adminUpdateBookingPayment(id, body) {
  return apiFetch(`/admin/bookings/${id}/payment`, {
    method: "PATCH",
    headers: JSON_HEADERS,
    credentials: "include",
    body: JSON.stringify(body),
  });
}

/**
 * Email the customer that their payment was received (paid + confirmed only).
 * @param {number} id
 * @returns {Promise<{message: string}>}
 */
export function adminSendBookingPaymentEmail(id) {
  return apiFetch(`/admin/bookings/${id}/payment-email`, {
    method: "POST",
    credentials: "include",
  });
}

/**
 * Internal follow-up (BookingStaffNoteIn). Only the keys sent change:
 * `contacted_by: "Long"` stamps "Long đã liên hệ" now, `null` clears it.
 * @param {number} id
 * @param {{staff_note?: string|null, contacted_by?: string|null}} body
 * @returns {Promise<BookingActionResult>}
 */
export function adminUpdateBookingStaffNote(id, body) {
  return apiFetch(`/admin/bookings/${id}/staff-note`, {
    method: "PATCH",
    headers: JSON_HEADERS,
    credentials: "include",
    body: JSON.stringify(body),
  });
}

/**
 * Cancelled → held again (confirmed, unpaid).
 * @param {number} id
 * @param {{mode: "transfer"|"cash", send_email?: boolean}} body
 * @returns {Promise<BookingActionResult>}
 */
export function adminRestoreBooking(id, body) {
  return apiFetch(`/admin/bookings/${id}/restore`, {
    method: "POST",
    headers: JSON_HEADERS,
    credentials: "include",
    body: JSON.stringify(body),
  });
}

/**
 * Move bookings (e.g. duplicates) to the trash — no email is sent.
 * @param {number[]} ids
 * @param {string|null} [deletedBy]
 * @returns {Promise<{success: boolean, count: number}>}
 */
export function adminTrashBookings(ids, deletedBy = null) {
  return apiFetch("/admin/bookings/trash", {
    method: "POST",
    headers: JSON_HEADERS,
    credentials: "include",
    body: JSON.stringify({ ids, deleted_by: deletedBy }),
  });
}

/** Take a booking out of the trash. @param {number} id @returns {Promise<BookingActionResult>} */
export function adminUntrashBooking(id) {
  return apiFetch(`/admin/bookings/${id}/untrash`, {
    method: "POST",
    credentials: "include",
  });
}
