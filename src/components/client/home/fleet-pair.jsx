import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { InfoTip } from "@/components/client/ui/info-tip";

const BUSES = "/assets/client/images/kingexpressbus";
const FLEET = [
  { key: "cabin", image: `${BUSES}/cabin/4.jpg`, className: "md:col-span-3" },
  { key: "sleeper", image: `${BUSES}/sleeper/1.jpg`, className: "md:col-span-2" },
];

/** The two bus types, photo first; what is on board sits in the info tip. */
export async function FleetPair() {
  const t = await getTranslations("client.home_page.fleet");
  return (
    <div className="grid gap-x-6 gap-y-8 md:grid-cols-5">
      {FLEET.map(({ key, image, className }) => (
        <figure key={key} className={className}>
          <div className="relative h-60 overflow-hidden bg-panel sm:h-80 lg:h-[26rem]">
            <Image
              src={image}
              alt={t(`${key}.name`)}
              fill
              sizes="(min-width: 768px) 60vw, 100vw"
              className="object-cover"
            />
          </div>
          <figcaption className="mt-3 flex items-center gap-2">
            <span className="ksb-heading-sm">{t(`${key}.name`)}</span>
            <InfoTip label={t("on_board", { name: t(`${key}.name`) })}>
              {t(`${key}.detail`)}
            </InfoTip>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
