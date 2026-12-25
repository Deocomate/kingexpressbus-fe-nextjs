import { getTranslations, setRequestLocale } from "next-intl/server";
import { OfficeFinder } from "@/components/client/contact/office-finder";
import { PhotoRow } from "@/components/client/photos/photo-row";
import { Breadcrumbs } from "@/components/client/ui/breadcrumbs";
import { ContactNumberIcon, ContactStatus, contactLinkProps } from "@/components/client/ui/contact-number";
import { buildPageMetadata } from "@/lib/seo";
import { listOffices } from "@/services/booking-api";
import { getWebProfile } from "@/services/client-api";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";
import { getContactNumbers, isSamePhone, readablePhone, telHref } from "@/utils/contact-numbers";
import { stopKey, stopPlace } from "@/utils/stop-map";

const PHOTOS = ["ha-noi-van-mieu", "sapa-ta-van", "ninh-binh-trang-an"];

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
/**
 * Points per province for the finder. Admin data lists some places twice under
 * slightly different names; those that look up to the same address are one.
 */
function groupPoints(groups, mainAddress) {
  const main = stopPlace({ name: mainAddress?.split(/\s+-\s+/)[0], address: mainAddress });
  const provinces = (Array.isArray(groups) ? groups : [])
    .map((group) => {
      const byQuery = new Map();
      for (const office of group.offices ?? []) {
        const place = stopPlace(office, group.province_name);
        if (!place) continue;
        const key = place.url ?? stopKey(place.query);
        const name = place.label.replace(/\s+/g, " ");
        if (byQuery.has(key)) continue;
        const address = (place.approx ? office.address?.trim() : place.text) || name;
        // One line is enough when the address already says the name.
        const repeats = stopKey(address).includes(stopKey(name));
        byQuery.set(key, {
          id: office.id,
          name: repeats ? address : name,
          address: repeats ? null : address,
          query: place.query,
          url: place.url,
          approx: place.approx,
          isMain: Boolean(main) && stopKey(place.text) === stopKey(main.text),
        });
      }
      const points = [...byQuery.values()].sort((a, b) => b.isMain - a.isMain);
      return { id: group.province_id, name: group.province_name, points };
    })
    .filter((group) => group.points.length > 0);

  if (main && !provinces.some((group) => group.points.some((point) => point.isMain))) {
    const point = { id: "main", name: mainAddress, address: null, query: main.query, url: null, approx: false, isMain: true };
    if (provinces.length > 0) provinces[0].points.unshift(point);
    else provinces.push({ id: "main", name: mainAddress, points: [point] });
  }
  return provinces;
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
  const provinces = groupPoints(officeGroups, webProfile.address);

  return (
    <main>
      <section className="ksb-hero">
        <div className="ksb-container grid gap-x-16 gap-y-5 py-7 md:py-12 lg:grid-cols-2 lg:items-center">
          <div className="lg:self-end">
            <Breadcrumbs
              className="mb-3"
              items={[
                { label: tNav("home"), href: localePath(locale, CLIENT_ROUTES.home) },
                { label: tNav("contact") },
              ]}
            />
            <h1 className="ksb-heading-lg">{t("hero.title")}</h1>
            <p className="mt-3 max-w-md text-lg leading-snug">{t("hero.hours")}</p>
          </div>
          <ul className="divide-y-2 divide-ink border-y-2 border-ink lg:col-start-2 lg:row-span-2 lg:row-start-1">
            {numbers.map((contact) => (
              <li key={contact.key}>
                <a
                  {...contactLinkProps(contact)}
                  className="flex items-center gap-4 py-4 transition-colors hover:bg-brand-300 sm:gap-6 sm:px-3"
                >
                  <ContactNumberIcon contact={contact} className="h-8 w-8 shrink-0" />
                  <span>
                    <span className="flex flex-wrap items-center gap-x-3 leading-tight">
                      {contact.label}
                      <ContactStatus contact={contact} className="font-semibold" />
                    </span>
                    <span className="ksb-time block whitespace-nowrap text-4xl leading-none md:text-5xl">
                      {readablePhone(contact.number, locale)}
                    </span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
          <ul className="flex flex-wrap gap-x-4 max-sm:text-base sm:gap-x-7 lg:self-start">
            {links.map((link) => (
              <li key={link.key}>
                <a
                  href={link.href}
                  target={link.external ? "_blank" : undefined}
                  rel={link.external ? "noopener noreferrer" : undefined}
                  className="inline-flex min-h-[44px] items-center font-semibold underline decoration-2 underline-offset-4 hover:decoration-4"
                >
                  {link.value}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {provinces.length > 0 ? (
        <section className="pb-12 pt-8 md:pb-16 md:pt-12">
          <div className="ksb-container">
            <h2 className="ksb-heading-md mb-3">{t("offices_title")}</h2>
            <OfficeFinder
              provinces={provinces}
              mainMapSrc={extractMapEmbedSrc(webProfile.map_embedded)}
              locale={locale}
            />
          </div>
        </section>
      ) : null}

      <section className="pb-12 md:pb-16">
        <div className="ksb-container">
          <PhotoRow photos={PHOTOS} />
        </div>
      </section>

      <section id="faq" className="ksb-section scroll-mt-28 border-t border-line">
        <div className="ksb-container">
          <h2 className="ksb-heading-md mb-6 md:mb-8">{t("faq_title")}</h2>
          <dl className="grid gap-x-16 gap-y-8 md:grid-cols-2">
            {t.raw("faq_items").map((item) => (
              <div key={item.question}>
                <dt className="text-lg font-semibold leading-snug">{item.question}</dt>
                <dd className="mt-1.5 max-w-prose text-muted">{item.answer}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </main>
  );
}
