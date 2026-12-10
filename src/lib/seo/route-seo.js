/**
 * Route-page SEO helpers: keyword-bearing copy built from real route data
 * (price, duration, departures, stops) so every route page is unique.
 */

/**
 * Admin stores durations either as free text ("6h - 7h 30m") or as a
 * time value ("04:30:00"). Normalize the time form to the free-text style.
 * @param {string | null | undefined} duration
 */
export function formatRouteDuration(duration) {
  if (!duration) return "";
  const text = String(duration).trim();
  const match = text.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!match) return text;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (!minutes) return `${hours}h`;
  return hours ? `${hours}h ${minutes}m` : `${minutes}m`;
}

/**
 * Google Maps search link for a place; works without coordinates.
 * @param {...(string | null | undefined)} parts
 */
export function googleMapsSearchUrl(...parts) {
  const query = parts
    .map((part) => (part ? String(part).trim() : ""))
    .filter(Boolean)
    .join(", ");
  if (!query) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

/** "HH:MM:SS" -> "HH:MM". */
export function shortTime(value) {
  return String(value || "").slice(0, 5);
}

/**
 * Stops that serve as pickup / drop-off points.
 * @param {{ stop_type: string }[]} stops
 */
export function splitRouteStops(stops) {
  const list = Array.isArray(stops) ? stops : [];
  return {
    pickups: list.filter((s) => s.stop_type === "pickup" || s.stop_type === "both"),
    dropoffs: list.filter((s) => s.stop_type === "dropoff" || s.stop_type === "both"),
  };
}

/**
 * Departure facts for one day of trips (sorted, de-duplicated times; price range).
 * @param {object[]} trips
 */
export function summarizeTrips(trips) {
  const list = Array.isArray(trips) ? trips : [];
  const times = Array.from(new Set(list.map((trip) => shortTime(trip.start_time))))
    .filter(Boolean)
    .sort();
  const prices = list
    .map((trip) => trip.effective_price ?? trip.price)
    .filter((price) => Number(price) > 0);
  const busNames = Array.from(new Set(list.map((trip) => trip.bus_name).filter(Boolean)));
  return {
    count: list.length,
    times,
    busNames,
    lowPrice: prices.length ? Math.min(...prices) : 0,
    highPrice: prices.length ? Math.max(...prices) : 0,
  };
}

/**
 * Routes worth linking from a route page: the reverse direction first, then
 * routes sharing the origin or destination.
 */
export function relatedRoutes(route, routes, limit = 8) {
  const others = (Array.isArray(routes) ? routes : []).filter(
    (item) => item.id !== route.id && item.slug,
  );
  const reverse = others.filter(
    (item) =>
      item.province_start_id === route.province_end_id &&
      item.province_end_id === route.province_start_id,
  );
  const sameEnds = others
    .filter(
      (item) =>
        !reverse.includes(item) &&
        (item.province_start_id === route.province_start_id ||
          item.province_end_id === route.province_end_id ||
          item.province_start_id === route.province_end_id),
    )
    .sort((a, b) => b.priority - a.priority);
  return [...reverse, ...sameEnds].slice(0, limit);
}

/** Group routes by origin province, keeping province priority order. */
export function groupRoutesByOrigin(routes, provinces) {
  const groups = [];
  for (const province of provinces || []) {
    const items = (routes || [])
      .filter((route) => route.province_start_id === province.id && route.slug)
      .sort((a, b) => b.priority - a.priority || a.name.localeCompare(b.name));
    if (items.length) groups.push({ province, routes: items });
  }
  return groups;
}
