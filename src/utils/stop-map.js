/**
 * Turns a pickup / drop-off point into something Google Maps can find.
 *
 * A stop with `map_url` and coordinates (set in admin) uses exactly those. The
 * others only have a name and usually the same text again as address, so the
 * keyless Google Maps embed looks them up by text. Raw names fail for about a third of them (the district is stored as
 * "Thành Phố Sapa", names hold bus-bay notes...), so each known stop has a
 * query checked by eye on 2026-12-23. Small wording changes move the pin by
 * kilometres, so look at the map again after editing one. The table is keyed
 * by stop name, not id: rename a stop in admin and the old query stops
 * applying by itself.
 *
 * `approx: true` marks a pin that is only the right area; the UI says so.
 */
const VERIFIED = {
  "14 hoang quoc viet cau giay": { query: "Số 14 Hoàng Quốc Việt, Nghĩa Đô, Cầu Giấy, Hà Nội" },
  "19 hang thiec": { query: "19 Hàng Thiếc, Hoàn Kiếm, Hà Nội" },
  "208 tran quang khai": { query: "208 Trần Quang Khải, Hoàn Kiếm, Hà Nội" },
  "210 tran quang khai": { query: "210 Trần Quang Khải, Hoàn Kiếm, Hà Nội" },
  "buyt bau kim chung dong anh": { query: "Thôn Bầu, Kim Chung, Đông Anh, Hà Nội", approx: true },
  "cv hoa binh bac tu liem": { query: "CV Hòa Bình - Bắc Từ Liêm, Hà Nội" },
  "san bay noi bai noi dia arrival e2": { query: "Nhà ga T1 Sân bay Nội Bài", approx: true },
  "san bay noi bai quoc te cot so 01": { query: "Nhà ga T2 Sân bay quốc tế Nội Bài" },
  "458 dien bien phu": { query: "458 Điện Biên Phủ, Sa Pa, Lào Cai" },
  "458 dien bien phu sapa": { query: "458 Điện Biên Phủ, Sa Pa, Lào Cai" },
  "8 vo van kiet soc son": { query: "8 Võ Văn Kiệt, Sóc Sơn, Hà Nội" },
  "nga tu nam hong dong anh": { query: "Ngã 4 Nam Hồng, Đông Anh, Hà Nội" },
  "nha hang diem hen coc san lao cai": { query: "Nhà hàng SaPa Điểm Hẹn, Cốc San, Lào Cai" },
  "07 doi cung hue": { query: "07 Đội Cung, Huế" },
  "07 doi cung tp hue": { query: "07 Đội Cung, Huế" },
  "duong 3 2": { query: "28 Đường 3 Tháng 2, Hải Châu, Đà Nẵng" },
  "so 28 duong 3 2 tp da nang": { query: "28 Đường 3 Tháng 2, Hải Châu, Đà Nẵng" },
  "105 ton duc thang": { query: "105 Tôn Đức Thắng, Hội An" },
  "105 ton duc thang tp hoi an": { query: "105 Tôn Đức Thắng, Hội An" },
  "central backpacker phong nha": { query: "Central Backpackers Hostel Phong Nha" },
  "central backpackers hostel phong nha": { query: "Central Backpackers Hostel Phong Nha" },
  "mike s travel agency tam coc": { query: "Mike's Travel Agency, Tam Cốc, Ninh Bình" },
  "mr khanh travel agency ninh binh": { query: "Mr Khanh Travel Agency, Ninh Bình" },
  "tam coc boat station": { query: "Bến thuyền Tam Cốc, Ninh Bình" },
  "trang an boat station": { query: "Tràng An Boat Station, Ninh Bình" },
  "travel agency tam coc": { query: "Mike's Travel Agency, Tam Cốc, Ninh Bình" },
  "100 tran phu ha giang": { query: "100 Đ. Trần Phú, P. Trần Phú, Hà Giang", approx: true },
  "ben xe ha giang": { query: "Bến xe khách Hà Giang" },
  "217 mot thang tu": { query: "217 Một Tháng Tư, Cát Bà, Hải Phòng" },
  "bai chay": { query: "Bãi Cháy, Hạ Long, Quảng Ninh", approx: true },
  "tuan chau harbor": { query: "Tuần Châu, Hạ Long, Quảng Ninh", approx: true },
};

export function stopKey(name) {
  return String(name ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * @param {{name?: string|null, address?: string|null, map_url?: string|null,
 *   latitude?: number|null, longitude?: number|null}|null|undefined} stop
 * @param {string|null|undefined} provinceName fallback area for unknown stops
 * @returns {{label: string, query: string, text: string, url: string|null, approx: boolean}|null}
 *   query: what the map looks up; text: the readable address;
 *   url: the company's own Google Maps link
 *   null when there is no text to look up
 */
export function stopPlace(stop, provinceName) {
  const name = stop?.name?.trim() ?? "";
  const address = stop?.address?.trim() ?? "";
  if (!name && !address) return null;
  const known = VERIFIED[stopKey(name)];
  const url = /^https:\/\//.test(stop.map_url ?? "") ? stop.map_url : null;
  if (stop.latitude != null && stop.longitude != null) {
    return {
      label: name || address,
      query: `${stop.latitude},${stop.longitude}`,
      // A real address (house number, street) beats the lookup text.
      text: address && stopKey(address) !== stopKey(name) ? address : (known?.query ?? name),
      url,
      approx: false,
    };
  }
  if (known) {
    return { label: name, query: known.query, text: known.query, url, approx: Boolean(known.approx) };
  }
  // Unknown stop: best text we have, and never claim the pin is exact.
  const text = (address || name).replace(/\s*\([^)]*\)/g, "").replace(/\s+[-–]\s+/g, ", ");
  const query = [text, provinceName?.trim()].filter(Boolean).join(", ");
  return { label: name || address, query, text: query, url, approx: true };
}

/**
 * Google Maps link of the main office: the stop whose name is the first part of
 * the address in the web profile. Null when no stop with a link matches.
 */
export function mainOfficeUrl(groups, mainAddress) {
  const key = stopKey(mainAddress?.split(/\s+-\s+/)[0]);
  if (!key || !Array.isArray(groups)) return null;
  const office = groups
    .flatMap((group) => group.offices ?? [])
    .find((stop) => stop.map_url && stopKey(stop.name) === key);
  return office ? stopPlace(office).url : null;
}

export function hasPoint(stop) {
  return stop?.latitude != null && stop?.longitude != null;
}

/** Straight-line distance in km between two { latitude, longitude } points. */
export function distanceKm(a, b) {
  const rad = (deg) => (deg * Math.PI) / 180;
  const h =
    Math.sin(rad(b.latitude - a.latitude) / 2) ** 2 +
    Math.cos(rad(a.latitude)) *
      Math.cos(rad(b.latitude)) *
      Math.sin(rad(b.longitude - a.longitude) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** 0.32 -> "300 m", 2.34 -> "2.3 km", 41.7 -> "42 km" */
export function formatDistance(km, locale) {
  if (km < 0.95) return `${Math.max(100, Math.round(km * 10) * 100)} m`;
  const digits = km < 10 ? 1 : 0;
  const number = km.toLocaleString(locale === "vi" ? "vi-VN" : "en-US", {
    maximumFractionDigits: digits,
  });
  return `${number} km`;
}

const HOTEL_AREA = "Hoàn Kiếm, Hà Nội";

/**
 * Hotel pickup is only offered in Hà Nội's Old Quarter: search there, and show
 * the quarter itself until the guest has typed enough to look up.
 */
export function hotelPlace(address, label) {
  const text = address.trim();
  if (text.length < 4) {
    return { label, query: "Phố cổ Hà Nội, Hoàn Kiếm, Hà Nội", approx: false, area: true };
  }
  return { label: text, query: `${text}, ${HOTEL_AREA}`, approx: true };
}

const EMBED = "https://www.google.com/maps";

/** Embed for one place. */
export function mapEmbedUrl({ query, zoom = 16, locale = "vi" }) {
  const params = new URLSearchParams({
    q: query,
    z: String(zoom),
    hl: locale,
    output: "embed",
  });
  return `${EMBED}?${params}`;
}

/** Embed for the drive between two places. */
export function mapEmbedRouteUrl({ from, to, locale = "vi" }) {
  const params = new URLSearchParams({
    saddr: from,
    daddr: to,
    hl: locale,
    output: "embed",
  });
  return `${EMBED}?${params}`;
}

/** Link that opens the place in Google Maps (app or site). */
export function mapsSearchUrl(query) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

/** Link for a place from stopPlace: the company's own link when there is one. */
export function placeUrl(place) {
  return place.url ?? mapsSearchUrl(place.query);
}
