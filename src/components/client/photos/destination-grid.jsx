import { useTranslations } from "next-intl";
import { PhotoTile } from "@/components/client/photos/photo-tile";
import { hrefFromHanoi } from "@/utils/route-from-hanoi";

const DESTINATIONS = [
  ["sapa", "sapa-ta-van"],
  ["ninh_binh", "ninh-binh-trang-an"],
  ["ha_long", "ha-long-bai-chay"],
  ["cat_ba", "cat-ba-lan-ha"],
  ["ha_giang", "ha-giang-ruong-bac-thang"],
  ["mai_chau", "mai-chau-thung-lung"],
  ["pu_luong", "pu-luong-ban-lang"],
  ["tuan_chau", "tuan-chau-hang-dua"],
  ["phong_nha", "phong-nha-thuyen"],
  ["hue", "hue-lang-khai-dinh"],
  ["da_nang", "da-nang-my-khe"],
  ["hoi_an", "hoi-an-song-hoai"],
];

/** Every destination as a photo, opening its route from Hà Nội. */
export function DestinationGrid({ routes, provinces, baseHref }) {
  const t = useTranslations("client.home_page.destinations");
  return (
    <div className="grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-4">
      {DESTINATIONS.map(([key, photo]) => (
        <PhotoTile
          key={key}
          photo={photo}
          href={hrefFromHanoi({ routes, provinces, baseHref, slug: key.replace("_", "-") })}
          label={t(`cities.${key}`)}
          detail={t(`tags.${key}`)}
          sizes="(min-width: 1024px) 23vw, (min-width: 640px) 33vw, 50vw"
          className="aspect-[4/3]"
        />
      ))}
    </div>
  );
}
