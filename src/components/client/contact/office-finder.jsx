"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { ExternalLink } from "lucide-react";
import { mapEmbedUrl, mapsSearchUrl } from "@/utils/stop-map";
import { cn } from "@/utils/cn";

/**
 * Offices and pickup points beside one map: pick a point and the map moves
 * there. Wide screens get every province in one scrolling list; phones get tabs
 * per province, with the map staying in view while the list scrolls under it.
 *
 * provinces: [{ id, name, points: [{ id, name, address, query, approx, isMain }] }]
 * `mainMapSrc`: the embed set in admin for the main office, when there is one.
 */
export function OfficeFinder({ provinces, mainMapSrc, locale }) {
  const t = useTranslations("client.contact");
  const [provinceId, setProvinceId] = useState(provinces[0].id);
  const [point, setPoint] = useState(provinces[0].points[0]);

  const src =
    point.isMain && mainMapSrc
      ? mainMapSrc
      : mapEmbedUrl({ query: point.query, zoom: point.approx ? 14 : 16, locale });

  function pickProvince(province) {
    setProvinceId(province.id);
    setPoint(province.points[0]);
  }

  return (
    <div>
      <div className="ksb-scroll-row gap-6 border-b border-line lg:hidden">
        {provinces.map((province) => (
          <button
            key={province.id}
            type="button"
            aria-pressed={province.id === provinceId}
            onClick={() => pickProvince(province)}
            className={cn("ksb-tab", province.id === provinceId && "ksb-tab--active")}
          >
            {province.name}
          </button>
        ))}
      </div>

      <div className="lg:mt-6 lg:grid lg:h-[36rem] lg:border-t-2 lg:border-ink lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="sticky top-14 z-elevated -mx-4 h-64 bg-panel sm:-mx-6 sm:h-80 lg:static lg:order-last lg:mx-0 lg:h-full">
          {/* A fresh iframe per address: changing src would add browser history. */}
          <iframe
            key={src}
            src={src}
            title={`${t("map_title")}: ${point.name}`}
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
            className="block h-full w-full border-0"
          />
        </div>

        <div className="min-h-0 lg:overflow-y-auto lg:border-b lg:border-line">
          {/* Every list is in the HTML, so search engines see all addresses. */}
          {provinces.map((province) => (
            <div
              key={province.id}
              className={cn(province.id !== provinceId && "max-lg:hidden")}
            >
            <h3 className="sticky top-0 z-[1] hidden border-b border-line bg-surface px-4 pb-1.5 pt-4 text-xl font-bold lg:block">
              {province.name}
            </h3>
            <ul className="divide-y divide-line">
              {province.points.map((item) => {
                const selected = item.id === point.id;
                return (
                  <li
                    key={item.id}
                    className={cn(
                      "flex items-center gap-4 pr-3 transition-colors",
                      selected ? "bg-brand-100" : "hover:bg-brand-50",
                    )}
                  >
                    <button
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        setPoint(item);
                        setProvinceId(province.id);
                      }}
                      className="min-h-[56px] min-w-0 flex-1 cursor-pointer py-3 pl-4 text-left leading-snug outline-offset-[-2px]"
                    >
                      <span className="block font-semibold">{item.name}</span>
                      {item.address ? (
                        <span className="block text-base text-muted">{item.address}</span>
                      ) : null}
                      {item.isMain ? (
                        <span className="block text-base">{t("main_office")}</span>
                      ) : null}
                      {selected && item.approx ? (
                        <span className="block text-sm">{t("approx")}</span>
                      ) : null}
                    </button>
                    {selected ? (
                      <a
                        href={mapsSearchUrl(item.query)}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${t("directions")}: ${item.name}`}
                        className="ksb-link min-h-[44px] shrink-0"
                      >
                        {t("directions")}
                        <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      </a>
                    ) : null}
                  </li>
                );
              })}
            </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
