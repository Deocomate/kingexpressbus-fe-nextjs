import { format as formatFns } from "date-fns";
import { enUS, vi } from "date-fns/locale";

/** Shared display helpers for client booking/route surfaces. */

const FALLBACK_BUS_IMAGE = "/assets/client/images/kingexpressbus/sleeper/1.jpg";
const FALLBACK_CITY_IMAGE = "/assets/client/images/city_imgs/ha-noi.jpg";

export function formatMoney(amount, locale) {
  const n = Number(amount) || 0;
  return `${n.toLocaleString(locale === "vi" ? "vi-VN" : "en-US")}đ`;
}

export function toIsoDate(date) {
  if (!date) return "";
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** IANA zone the business operates in. */
const BUSINESS_TIME_ZONE = "Asia/Ho_Chi_Minh";

const businessDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: BUSINESS_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/**
 * Today's date in the business timezone as YYYY-MM-DD.
 * Independent of the host timezone, so server render and hydration agree.
 */
export function todayIso(now = new Date()) {
  const parts = businessDateFormatter.formatToParts(now);
  const part = (type) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function parseIsoDate(iso) {
  if (!iso || typeof iso !== "string") return undefined;
  const parts = iso.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return undefined;
  const [year, month, day] = parts;
  const date = new Date(year, month - 1, day, 0, 0, 0, 0);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export function dateFnsLocaleFor(locale) {
  return locale === "en" ? enUS : vi;
}

export function formatDisplayDate(iso, locale = "vi") {
  const date = parseIsoDate(iso);
  if (!date) return "";
  if (locale === "en") {
    return formatFns(date, "dd MMM yyyy", { locale: enUS });
  }
  return formatFns(date, "dd/MM/yyyy", { locale: vi });
}

export function formatIsoDate(iso) {
  if (!iso || typeof iso !== "string") return "";
  const [y, m, d] = iso.split("-");
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
}

export function tripDurationMinutes(startTime, endTime) {
  const [sh, sm] = String(startTime).slice(0, 5).split(":").map(Number);
  const [eh, em] = String(endTime).slice(0, 5).split(":").map(Number);
  const start = sh * 60 + sm;
  let end = eh * 60 + em;
  if (end < start) end += 24 * 60;
  return end - start;
}

export function formatDurationMinutes(minutes, t) {
  const total = Math.max(0, Number(minutes) || 0);
  return t("trip_card.duration_format", {
    hours: Math.floor(total / 60),
    minutes: total % 60,
  });
}

/** Normalize bus/route image JSON (array | string | null) to a string[]. */
export function normalizeImageList(value) {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value.filter((item) => typeof item === "string" && item.trim());
  }
  if (typeof value === "string" && value.trim()) return [value.trim()];
  return [];
}

/** Our own cabin buses come in more than one interior; Queen cabins are another fleet. */
export function hasCabinVariants(trip) {
  const name = trip?.bus_name ?? "";
  return /cabin/i.test(name) && !/queen/i.test(name);
}

export function primaryBusImage(trip, fallback = FALLBACK_BUS_IMAGE) {
  const fromList = normalizeImageList(trip?.bus_images);
  if (fromList[0]) return fromList[0];
  if (typeof trip?.thumbnail_url === "string" && trip.thumbnail_url) {
    return trip.thumbnail_url;
  }
  return fallback;
}

export function routeThumbnail(route, fallback = FALLBACK_CITY_IMAGE) {
  if (typeof route?.thumbnail_url === "string" && route.thumbnail_url) {
    return route.thumbnail_url;
  }
  return fallback;
}

export { FALLBACK_BUS_IMAGE, FALLBACK_CITY_IMAGE };
