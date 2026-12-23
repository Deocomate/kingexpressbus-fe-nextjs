import { getTranslations, setRequestLocale } from "next-intl/server";
import { ContactNumberLink } from "@/components/client/ui/contact-number";
import { Disclosure, FaqList } from "@/components/client/ui/faq-list";
import { PageHero } from "@/components/client/ui/page-hero";
import { buildPageMetadata } from "@/lib/seo";
import { listOffices } from "@/services/booking-api";
import { getWebProfile } from "@/services/client-api";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";
import { getContactNumbers, isSamePhone, telHref } from "@/utils/contact-numbers";
import { mapEmbedUrl, mapsSearchUrl, stopPlace } from "@/utils/stop-map";

const HERO_IMAGE = "/assets/client/images/city_imgs/ha-noi.jpg";

function safeExternalUrl(url) {
  if (!url) return null;
  const trimmed = url.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : null;
}
function extractMapEmbedSrc(rawMapEmbed) {
  if (!rawMapEmbed) return null;
  const match = rawMapEmbed.match(/src=["']([^"']+)["']/i);
  if (!match) return null;
  const candidate = match[1];
  return /^https?:\/\//i.test(candidate) ? candidate : null;
}
/** Offices per province; admin data lists some of them more than once. */
function groupOffices(groups) {
  return (Array.isArray(groups) ? groups : [])
    .map((group) => {
      const byName = new Map(
        (group.offices ?? [])
          .filter((office) => office.name)
          .map((office) => [office.name.trim().toLowerCase(), office]),
      );
      return {
        id: group.province_id,
        name: group.province_name,
        offices: [...byName.values()],
      };
    })
    .filter((group) => group.offices.length > 0);
}

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({
    locale,
    namespace: "client.contact",
  });
  return buildPageMetadata({
    title: t("meta.title"),
    description: t("meta.description"),
    locale,
    path: CLIENT_ROUTES.contact,
  });
}
export default async function ContactPage({ params }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, tNav, webProfile, officeGroups] = await Promise.all([
    getTranslations("client.contact"),
    getTranslations("client.nav"),
    getWebProfile(),
    listOffices(),
  ]);
  const numbers = getContactNumbers(webProfile);
  const carePhone = numbers.some((n) => isSamePhone(n.number, webProfile.phone))
    ? null
    : webProfile.phone;
  const links = [
    { key: "care", value: carePhone, href: carePhone && telHref(carePhone) },
    { key: "email", value: webProfile.email, href: webProfile.email && `mailto:${webProfile.email}` },
    { key: "zalo", value: "Zalo", href: safeExternalUrl(webProfile.zalo_url), external: true },
    { key: "facebook", value: "Facebook", href: safeExternalUrl(webProfile.facebook_url), external: true },
  ].filter((link) => link.href);
  const provinces = groupOffices(officeGroups);
  const mapSrc =
    extractMapEmbedSrc(webProfile.map_embedded) ??
    (webProfile.address ? mapEmbedUrl({ query: webProfile.address, zoom: 16, locale }) : null);

  return (
    <main>
      <PageHero
        title={t("hero.title")}
        image={HERO_IMAGE}
        breadcrumbs={[
          { label: tNav("home"), href: localePath(locale, CLIENT_ROUTES.home) },
          { label: tNav("contact") },
        ]}
      />

      <section className="ksb-section">
        <div className="ksb-container grid gap-12 lg:grid-cols-2 lg:gap-20">
          <div>
            <div className="space-y-2">
              {numbers.map((contact) => (
                <ContactNumberLink
                  key={contact.key}
                  contact={contact}
                  className="flex min-h-[44px] items-center gap-3 text-xl hover:underline"
                  iconClassName="h-5 w-5"
                />
              ))}
            </div>
            <dl className="ksb-facts mt-6">
              {links.map((link) => (
                <div key={link.key}>
                  <dt>{t(`channels.${link.key}`)}</dt>
                  <dd className="break-words">
                    <a
                      href={link.href}
                      target={link.external ? "_blank" : undefined}
                      rel={link.external ? "noopener noreferrer" : undefined}
                      className="underline-offset-4 hover:underline"
                    >
                      {link.value}
                    </a>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <div>
            <h2 className="ksb-heading-sm mb-4">{t("hours.title")}</h2>
            <dl className="ksb-facts">
              <div>
                <dt>{t("hours.weekday_label")}</dt>
                <dd className="ksb-time text-2xl leading-none">07:00 - 22:00</dd>
              </div>
              <div>
                <dt>{t("hours.weekend_label")}</dt>
                <dd className="ksb-time text-2xl leading-none">08:00 - 21:00</dd>
              </div>
            </dl>
            <p className="mt-3 text-muted">{t("hours.note")}</p>
          </div>
        </div>
      </section>

      {provinces.length > 0 ? (
        <section className="ksb-section border-t border-line">
          <div className="ksb-container grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-20">
            <h2 className="ksb-heading-md">{t("offices_title")}</h2>
            <div className="divide-y divide-line border-y border-line">
              {provinces.map((province) => (
                <Disclosure
                  key={province.id}
                  title={province.name}
                  aside={province.offices.length}
                >
                  <ul className="pb-4">
                    {province.offices.map((office) => (
                      <li key={office.id} className="flex items-start gap-6 py-2">
                        <div className="min-w-0 flex-1">
                          <p>{office.name}</p>
                          {office.address && office.address !== office.name ? (
                            <p className="text-sm text-muted">{office.address}</p>
                          ) : null}
                        </div>
                        <a
                          href={mapsSearchUrl(stopPlace(office, province.name).query)}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${t("view_map")}: ${office.name}`}
                          className="ksb-link shrink-0"
                        >
                          {t("view_map")}
                        </a>
                      </li>
                    ))}
                  </ul>
                </Disclosure>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section id="faq" className="ksb-section scroll-mt-28 border-t border-line">
        <div className="ksb-container grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-20">
          <h2 className="ksb-heading-md">{t("faq_title")}</h2>
          <FaqList items={t.raw("faq_items")} />
        </div>
      </section>

      {mapSrc ? (
        <iframe
          src={mapSrc}
          title={t("map_title")}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
          className="block h-80 w-full border-0 bg-panel md:h-[26rem]"
        />
      ) : null}
    </main>
  );
}
