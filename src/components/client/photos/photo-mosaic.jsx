import { useTranslations } from "next-intl";
import { PhotoTile } from "@/components/client/photos/photo-tile";
import { cn } from "@/utils/cn";
import { hrefFromHanoi } from "@/utils/route-from-hanoi";

const TILES = [
  { photo: "sapa-muong-hoa", slug: "sapa" },
  { photo: "ha-long-ti-top", slug: "ha-long" },
  { photo: "hoi-an-den-long", slug: "hoi-an" },
  { photo: "phong-nha-hang-dong", slug: "phong-nha" },
  { photo: "pu-luong-be-tre", slug: "pu-luong" },
];

/** One large and four small photos on the home page, each opening its route. */
export function PhotoMosaic({ routes, provinces, baseHref }) {
  const t = useTranslations("client.photos.items");
  return (
    <div className="grid grid-cols-2 gap-1 lg:grid-cols-4">
      {TILES.map(({ photo, slug }, index) => (
        <PhotoTile
          key={photo}
          photo={photo}
          href={hrefFromHanoi({ routes, provinces, baseHref, slug })}
          label={t(`${photo}.caption`)}
          sizes={index ? "(min-width: 1024px) 23vw, 50vw" : "(min-width: 1024px) 46vw, 100vw"}
          className={cn("aspect-[4/3]", index === 0 && "col-span-2 lg:row-span-2 lg:aspect-auto")}
        />
      ))}
    </div>
  );
}
