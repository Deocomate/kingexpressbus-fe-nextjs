import { MessageCircle } from "lucide-react";
import { SearchBar } from "@/components/client/search/search-bar";
import { ContactNumberLink } from "@/components/client/ui/contact-number";
import { PageHero } from "@/components/client/ui/page-hero";
import { getContactNumbers } from "@/utils/contact-numbers";

export function ContactHeroSection({
  t,
  locale,
  provinces,
  webProfile,
  zaloUrl,
  stats,
  breadcrumbs,
}) {
  const contactNumbers = getContactNumbers(webProfile);
  const statItems = [
    { label: t("hero.stats.routes"), value: stats.routeCount },
    { label: t("hero.stats.fleet"), value: stats.busCount },
    { label: t("hero.stats.trips"), value: stats.tripCount },
  ];
  return (
    <PageHero
      size="lg"
      image="/assets/client/images/city_imgs/ha-noi.jpg"
      eyebrow={t("hero.badge")}
      title={t("hero.title")}
      description={t("hero.subtitle")}
      breadcrumbs={breadcrumbs}
      meta={
        <>
          {contactNumbers.map((contact) => (
            <ContactNumberLink
              key={contact.key}
              contact={contact}
              className={`${contact.key === "whatsapp" ? "ksb-btn-ghost" : "ksb-btn-primary"} px-5 text-sm`}
            />
          ))}
          {zaloUrl ? (
            <a
              href={zaloUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="ksb-btn-ghost px-5 text-sm"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              {t("hero.zalo_cta")}
            </a>
          ) : null}
        </>
      }
    >
      <SearchBar locale={locale} provinces={provinces} />
      <dl className="mt-6 grid gap-3 sm:grid-cols-3">
        {statItems.map((item) => (
          <div
            key={item.label}
            className="rounded-panel border border-white/15 bg-white/10 p-4 text-white backdrop-blur-sm"
          >
            <dt className="text-xs font-semibold uppercase tracking-wider text-white/70">
              {item.label}
            </dt>
            <dd className="mt-1.5 font-numeric text-3xl font-extrabold">
              {item.value.toLocaleString("vi-VN")}+
            </dd>
          </div>
        ))}
      </dl>
    </PageHero>
  );
}
