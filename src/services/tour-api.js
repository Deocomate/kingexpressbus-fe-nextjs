import { apiFetch } from "@/services/api-base";
import { withTourCover } from "@/utils/place-covers";

export async function listTours() {
  const tours = await apiFetch("/tours", { revalidate: 60 });
  return tours.map(withTourCover);
}

export async function getTourBySlug(slug) {
  return withTourCover(
    await apiFetch(`/tours/${encodeURIComponent(slug)}`, { revalidate: 30 }),
  );
}

export function createTourBooking(payload) {
  return apiFetch("/tour-bookings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(payload),
  });
}

/** Full detail requires signed success URL query params (same contract as bus bookings). */
export function getSignedTourBooking(bookingId, expires, signature) {
  const qs = new URLSearchParams({ expires, signature });
  return apiFetch(`/tour-bookings/${bookingId}?${qs.toString()}`, {
    cache: "no-store",
  });
}
