import { useTranslations } from "next-intl";
import { Photo } from "@/components/client/photos/photo";
import credits from "@/data/place-photos.json";
import { cn } from "@/utils/cn";
import { photoSrc } from "@/utils/place-covers";

const COLUMNS = { 2: "lg:grid-cols-2", 3: "lg:grid-cols-3", 4: "lg:grid-cols-4" };

/** Two to four captioned scenery photos: one line on desktop, a swipeable row on phones. */
export function PhotoRow({ photos, className }) {
  const t = useTranslations("client.photos");
  if (!photos?.length) return null;
  return (
    <ul
      className={cn(
        "ksb-scroll-row snap-x scroll-px-4 gap-3 sm:scroll-px-6 lg:grid lg:gap-6",
        COLUMNS[photos.length],
        className,
      )}
    >
      {photos.map((key) => (
        <li key={key} className="w-[80%] shrink-0 snap-start sm:w-[46%] lg:w-auto">
          <figure>
            <div className="relative aspect-[3/2] overflow-hidden bg-panel">
              <Photo
                src={photoSrc(key)}
                alt={t(`items.${key}.alt`)}
                sizes={`(min-width: 1024px) ${Math.round(92 / photos.length)}vw, (min-width: 640px) 46vw, 80vw`}
                className="object-cover"
              />
            </div>
            <figcaption className="mt-2 leading-snug">
              <span className="block font-semibold">{t(`items.${key}.caption`)}</span>
              <span className="block text-sm text-muted">
                {t("by", { author: credits[key].author })}
              </span>
            </figcaption>
          </figure>
        </li>
      ))}
    </ul>
  );
}
