/** Scenery photos in public/; credits and sizes live in data/place-photos.json. */
export const PHOTOS_PREFIX = "/assets/client/images/places/";
export const photoSrc = (key) => `${PHOTOS_PREFIX}${key}.jpg`;

const STOCK_PREFIX = "/assets/client/images/city_imgs/";

// Places whose seeded picture shows somewhere else (Mai Châu had Ninh Bình...).
const PLACE_COVERS = {
  "mai-chau": "mai-chau-thung-lung",
  "pu-luong": "pu-luong-ban-lang",
  "ha-long": "ha-long-ti-top",
  "tuan-chau": "tuan-chau-hang-dua",
};

/** Photos of each place, shown on the pages of routes going there. */
export const PLACE_PHOTOS = {
  sapa: ["sapa-muong-hoa", "sapa-cat-cat", "sapa-ta-van", "sapa-lao-chai"],
  "ha-long": ["ha-long-ti-top", "ha-long-bai-chay"],
  "tuan-chau": ["tuan-chau-hang-dua", "tuan-chau-ben-tau"],
  "cat-ba": ["cat-ba-lan-ha", "cat-ba-lang-chai"],
  "mai-chau": ["mai-chau-thung-lung", "mai-chau-ban-lac"],
  "pu-luong": ["pu-luong-be-tre", "pu-luong-ban-lang"],
  "ninh-binh": ["ninh-binh-trang-an", "ninh-binh-tam-coc"],
  "ha-giang": ["ha-giang-ma-pi-leng", "ha-giang-ruong-bac-thang"],
  "phong-nha": ["phong-nha-hang-dong", "phong-nha-thuyen"],
  hue: ["hue-dai-noi", "hue-lang-khai-dinh"],
  "da-nang": ["da-nang-hai-van", "da-nang-my-khe"],
  "hoi-an": ["hoi-an-song-hoai", "hoi-an-den-long"],
  "ha-noi": ["ha-noi-van-mieu", "ha-noi-lang-huong"],
};

// First photo is the cover; all follow the places in the tour's itinerary.
const TOUR_PHOTOS = {
  "fansipan-day-trip": ["sapa-lao-chai", "sapa-ta-van", "sapa-muong-hoa"],
  "cat-cat-village": ["sapa-ta-van", "sapa-lao-chai", "sapa-muong-hoa"],
  "sapa-city-ham-rong": ["sapa-cat-cat", "sapa-ta-van", "sapa-muong-hoa"],
};

/** Place slug a route slug ends in: "ha-noi-mai-chau" → "mai-chau". */
export function routeDestination(routeSlug) {
  const slug = String(routeSlug ?? "");
  return Object.keys(PLACE_PHOTOS).find((place) => slug.endsWith(`-${place}`)) ?? null;
}

export function tourPhotos(tourSlug) {
  return TOUR_PHOTOS[tourSlug] ?? [];
}

// Only an empty or seeded stock picture is replaced; one set in admin stays.
function withCover(item, cover) {
  const current = item.thumbnail_url;
  if (!cover || (current && !current.startsWith(STOCK_PREFIX))) return item;
  return { ...item, thumbnail_url: photoSrc(cover) };
}

export function withRouteCover(route) {
  return withCover(route, PLACE_COVERS[routeDestination(route.slug)]);
}

export function withTourCover(tour) {
  return withCover(tour, tourPhotos(tour.slug)[0]);
}
