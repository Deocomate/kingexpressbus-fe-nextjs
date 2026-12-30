import { normalizeImageList } from "@/utils/client-format";

/**
 * The bus types as the company tells customers, in page order. One type can be
 * several buses in the admin: a cabin is the same bus sold as single or double.
 * `key` is the link to the type (/bus-pictures#cabin) and its message key.
 */
const BUS_TYPES = [
  { key: "cabin", test: /cabin/i },
  { key: "vip-32-sleeper", test: /vip.*sleeper/i },
  { key: "normal-sleeper", test: /sleeper/i },
  { key: "limousine", test: /limousine/i },
];

/** Queen buses are another fleet, not one of the company's own types. */
const OTHER_FLEET = /queen/i;

/**
 * Low-resolution stand-ins from the web, one with another company's watermark.
 * Limousine shows up by itself once real photos are uploaded in the admin.
 */
const STAND_IN_PHOTOS = /\/kingexpressbus\/limousine\/[12]\.png$/;

/** The cabin_double folder holds copies of the photos in the cabin folder. */
function photoIdentity(src) {
  return src.replace("/kingexpressbus/cabin_double/", "/kingexpressbus/cabin/");
}

function busPhotos(bus) {
  const list = normalizeImageList(bus.image_list_url);
  return list.length ? list : normalizeImageList(bus.thumbnail_url);
}

/** Bus types that have photos, as { key, images }. */
export function busPictureGroups(buses) {
  const photos = new Map(BUS_TYPES.map(({ key }) => [key, new Map()]));
  for (const bus of buses) {
    const type = OTHER_FLEET.test(bus.name)
      ? undefined
      : BUS_TYPES.find(({ test }) => test.test(bus.name));
    if (!type) continue;
    for (const src of busPhotos(bus)) {
      const known = photos.get(type.key);
      const identity = photoIdentity(src);
      if (!STAND_IN_PHOTOS.test(src) && !known.has(identity)) known.set(identity, src);
    }
  }
  return BUS_TYPES.map(({ key }) => ({ key, images: [...photos.get(key).values()] })).filter(
    ({ images }) => images.length > 0,
  );
}
