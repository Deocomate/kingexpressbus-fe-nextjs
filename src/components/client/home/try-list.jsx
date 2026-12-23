import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { TravelArt } from "@/components/client/travel/travel-art";
import { hrefFromHanoi } from "@/utils/route-from-hanoi";

const EXPERIENCES = ["ha_noi", "sapa", "ninh_binh", "ha_giang", "hue", "hoi_an"];

/** What to do on arrival, one scene per place; each links to its bus. */
export async function TryList({ routes, provinces, baseHref }) {
  const t = await getTranslations("client.home_page.try_list");
  return (
    <ul className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-6 lg:gap-x-10">
      {EXPERIENCES.map((key) => (
        <li key={key}>
          <Link
            href={hrefFromHanoi({ routes, provinces, baseHref, slug: key.replace("_", "-") })}
            className="group block"
          >
            <TravelArt
              name={key}
              className="w-full max-w-40 transition-transform duration-300 group-hover:-translate-y-1.5 group-focus-visible:-translate-y-1.5 group-active:-translate-y-1.5"
            />
            <span className="mt-4 block font-display text-xl font-bold leading-tight decoration-brand-500 decoration-[3px] underline-offset-4 group-hover:underline">
              {t(`${key}.name`)}
            </span>
            <span className="block text-muted">{t(`${key}.place`)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
