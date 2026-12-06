import { Clock, ShieldCheck } from "lucide-react";
import { SearchBar } from "@/components/client/search/search-bar";
import { HeroChip, PageHero } from "@/components/client/ui/page-hero";

/** CMS page hero with the trip search bar under the title. */
export function CmsPageHero({ t, locale, provinces, title, updatedAtDisplay, breadcrumbs }) {
  return (
    <PageHero
      image="/assets/client/images/city_imgs/da-nang.jpg"
      eyebrow={t("hero.badge")}
      title={title}
      description={t("hero.description")}
      breadcrumbs={breadcrumbs}
      meta={
        <>
          {updatedAtDisplay ? (
            <HeroChip icon={Clock}>
              {t("hero.updated_at", { datetime: updatedAtDisplay })}
            </HeroChip>
          ) : null}
          <HeroChip icon={ShieldCheck}>{t("hero.trust_note")}</HeroChip>
        </>
      }
    >
      <SearchBar locale={locale} provinces={provinces} />
    </PageHero>
  );
}
