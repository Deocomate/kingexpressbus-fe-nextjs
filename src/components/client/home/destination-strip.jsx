import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

// Static curated photos; each links to the route from Hà Nội when one exists.
const DESTINATIONS = [
  { key: "sapa", image: "sapa.jpg" },
  { key: "ninh_binh", image: "ninh-binh.jpg" },
  { key: "ha_giang", image: "ha-giang.jpg" },
  { key: "cat_ba", image: "cat-ba.jpg" },
  { key: "phong_nha", image: "phong-nha.jpg" },
  { key: "hue", image: "hue.jpg" },
  { key: "da_nang", image: "da-nang.jpg" },
  { key: "hoi_an", image: "hoi-an.jpg" },
];

/**
 * Row of destination photos. On desktop the one under the pointer or keyboard
 * focus widens and shows its line of text; on touch it is a swipeable row with
 * every caption visible.
 */
export async function DestinationStrip({ routes, provinces, baseHref }) {
  const t = await getTranslations("client.home_page.destinations");
  const provinceId = (key) =>
    provinces.find((p) => p.slug === key.replace("_", "-"))?.id;
  const hanoiId = provinces.find((p) => p.slug === "ha-noi")?.id;

  return (
    <div className="ksb-scroll-row snap-x">
      <div className="ksb-filmstrip lg:w-full">
        {DESTINATIONS.map(({ key, image }) => {
          const endId = provinceId(key);
          const route = routes.find(
            (r) =>
              endId && r.province_start_id === hanoiId && r.province_end_id === endId,
          );
          return (
            <Link
              key={key}
              href={route ? `${baseHref}/${route.slug}` : baseHref}
              className="group snap-start"
            >
              <Image
                src={`/assets/client/images/city_imgs/${image}`}
                alt=""
                fill
                sizes="(min-width: 1024px) 34vw, 14rem"
                className="object-cover"
              />
              <span className="absolute bottom-0 left-0 bg-contrast-900 px-3 py-2 text-white">
                <span className="block whitespace-nowrap font-display text-xl font-bold leading-tight">
                  {t(`cities.${key}`)}
                </span>
                <span className="block whitespace-nowrap text-sm lg:hidden lg:group-hover:block lg:group-focus-visible:block">
                  {t(`tags.${key}`)}
                </span>
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
