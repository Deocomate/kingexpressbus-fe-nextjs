/**
 * Trip list filters: pure functions shared by the filter panel and its counts.
 * `item` is the light view of a trip the route page hands to the browser:
 * { id, start, price, bus, services, bookable }.
 */
export const TIME_RANGES = ["early_morning", "morning", "afternoon", "evening", "night"];
export const SORTS = ["recommended", "earliest", "latest", "price_low", "price_high"];

export const EMPTY_FILTERS = {
  sort: "recommended",
  timeRanges: [],
  buses: [],
  services: [],
  priceMax: null,
  hasSeats: false,
};

export function timeRangeOf(start) {
  const hour = Number(String(start).split(":")[0]);
  if (hour >= 5 && hour < 8) return "early_morning";
  if (hour >= 8 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  if (hour >= 17 && hour < 21) return "evening";
  return "night";
}

const MATCHERS = {
  timeRanges: (item, f) => !f.timeRanges.length || f.timeRanges.includes(timeRangeOf(item.start)),
  buses: (item, f) => !f.buses.length || f.buses.includes(item.bus),
  services: (item, f) => f.services.every((service) => item.services.includes(service)),
  priceMax: (item, f) => f.priceMax == null || item.price <= f.priceMax,
  hasSeats: (item, f) => !f.hasSeats || item.bookable,
};

/** `skip` leaves one group out, to count what each of its options would show. */
export function filterTrips(items, filters, skip) {
  return items.filter((item) =>
    Object.entries(MATCHERS).every(([key, matches]) => key === skip || matches(item, filters)),
  );
}

const SORTERS = {
  earliest: (a, b) => a.start.localeCompare(b.start),
  latest: (a, b) => b.start.localeCompare(a.start),
  price_low: (a, b) => a.price - b.price,
  price_high: (a, b) => b.price - a.price,
};

export function sortTrips(items, sort) {
  return SORTERS[sort] ? [...items].sort(SORTERS[sort]) : items;
}

/** Choices worth offering for this day: only what tells its trips apart. */
export function filterOptions(items) {
  const unique = (values) => Array.from(new Set(values));
  const prices = unique(items.map((item) => item.price)).sort((a, b) => a - b);
  return {
    timeRanges: TIME_RANGES.filter((key) => items.some((item) => timeRangeOf(item.start) === key)),
    buses: unique(items.map((item) => item.bus)).sort(),
    services: unique(items.flatMap((item) => item.services))
      .filter((service) => !items.every((item) => item.services.includes(service)))
      .sort(),
    prices,
    hasSoldOut: items.some((item) => !item.bookable),
  };
}

export function countActive(filters) {
  return (
    filters.timeRanges.length +
    filters.buses.length +
    filters.services.length +
    (filters.priceMax != null ? 1 : 0) +
    (filters.hasSeats ? 1 : 0)
  );
}

function list(value) {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

/** Filters from the page's search params, so a filtered list can be shared. */
export function filtersFromParams(params) {
  const priceMax = Number(params.price_max);
  return {
    sort: SORTS.includes(params.sort) ? params.sort : EMPTY_FILTERS.sort,
    timeRanges: list(params.time_ranges).filter((key) => TIME_RANGES.includes(key)),
    buses: list(params.bus),
    services: list(params.services),
    priceMax: priceMax > 0 ? priceMax : null,
    hasSeats: params.has_seats === "1",
  };
}

const FILTER_PARAMS = ["sort", "time_ranges", "bus", "services", "price_min", "price_max", "has_seats"];

/** Current query string with the filter params replaced by `filters`. */
export function filtersToQuery(search, filters) {
  const query = new URLSearchParams(search);
  FILTER_PARAMS.forEach((name) => query.delete(name));
  if (filters.sort !== EMPTY_FILTERS.sort) query.set("sort", filters.sort);
  filters.timeRanges.forEach((value) => query.append("time_ranges", value));
  filters.buses.forEach((value) => query.append("bus", value));
  filters.services.forEach((value) => query.append("services", value));
  if (filters.priceMax != null) query.set("price_max", String(filters.priceMax));
  if (filters.hasSeats) query.set("has_seats", "1");
  return query.toString();
}
