"use client";

/**
 * Mixed cabins in one booking ("2 cabin đôi + 1 cabin đơn"). Each cabin type is
 * its own trip, so extra tickets are picked from the trips leaving together
 * with the main one. Same rule as the backend's booking_tickets.py.
 */
import { useQuery } from "@tanstack/react-query";
import { listRoutes, searchTrips } from "@/services/booking-api";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { digitsOnly } from "@/views/admin/bookings/booking-payment-dialog";
import { busTypeLabel } from "@/views/admin/bookings/booking-table-cells";

const SAME_BUS_MINUTES = 5;
const currency = new Intl.NumberFormat("vi-VN");

const minutes = (time) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};

export const tripPrice = (trip) => trip.effective_price ?? trip.price;

/** Trips of one route on a date, always fresh: seats and prices move. */
export function useRouteTrips(routeId, date, enabled = true) {
  const routesQuery = useQuery({
    queryKey: ["quick-ticket-routes"],
    queryFn: () => listRoutes(),
    enabled,
  });
  const route = routesQuery.data?.find((r) => r.id === routeId);
  const tripsQuery = useQuery({
    queryKey: ["quick-ticket-trips", String(routeId), date],
    queryFn: () =>
      searchTrips({
        originProvinceId: route.province_start_id,
        destinationProvinceId: route.province_end_id,
        date,
      }),
    enabled: enabled && !!route && !!date,
    staleTime: 0,
  });
  return (tripsQuery.data ?? [])
    .filter((t) => t.route_id === routeId)
    .sort((a, b) => a.start_time.localeCompare(b.start_time));
}

/** Other cabin types that leave together with `main`. */
export function mixableTrips(main, trips) {
  if (!main || !/cabin/i.test(main.bus_name)) return [];
  return trips.filter(
    (t) =>
      t.bus_name !== main.bus_name &&
      /cabin/i.test(t.bus_name) &&
      Math.abs(minutes(t.start_time) - minutes(main.start_time)) <=
        SAME_BUS_MINUTES,
  );
}

/** `[{trip_id, quantity}]` for the API; counts of trips that no longer fit are dropped. */
export function extraTickets(options, counts) {
  return options
    .filter((t) => counts[t.trip_id] > 0)
    .map((t) => ({ trip_id: t.trip_id, quantity: counts[t.trip_id] }));
}

/** `counts`: trip id → number of extra tickets. `priceOf` defaults to today's price. */
export function ExtraTicketsField({
  options,
  counts,
  onChange,
  priceOf = tripPrice,
  disabled,
}) {
  if (!options.length) return null;
  return (
    <div className="space-y-1.5 sm:col-span-2">
      <Label>Đặt kèm loại cabin khác (cùng giờ)</Label>
      {options.map((t) => (
        <div
          key={t.trip_id}
          className="flex items-center gap-3 rounded-admin-md border border-admin-border px-3 py-2 text-sm"
        >
          <label htmlFor={`extra-${t.trip_id}`} className="min-w-0 flex-1">
            <span className="block text-admin-ink">
              {busTypeLabel(t.bus_name)}
            </span>
            <span className="block text-xs text-admin-muted">
              {currency.format(priceOf(t))}đ ·{" "}
              {t.is_blocked || t.available_seats < 1
                ? "Hết chỗ / nghỉ"
                : `còn ${t.available_seats}`}
            </span>
          </label>
          <Input
            id={`extra-${t.trip_id}`}
            inputMode="numeric"
            className="w-20 text-right tabular-nums"
            disabled={disabled}
            value={counts[t.trip_id] ?? 0}
            onChange={(e) =>
              onChange({ ...counts, [t.trip_id]: digitsOnly(e.target.value) })
            }
          />
        </div>
      ))}
    </div>
  );
}
