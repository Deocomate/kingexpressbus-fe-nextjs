import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ContactNumberLink } from "@/components/client/ui/contact-number";
import { FooterCtaGate } from "@/components/client/layout/footer-cta-gate";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";
import { googleMapsSearchUrl } from "@/lib/seo/route-seo";
import {
  getContactNumbers,
  isSamePhone,
  telHref,
} from "@/utils/contact-numbers";

const FOOTER_POPULAR_ROUTES = 8;

/** Site footer: yellow booking band, contact details, route links. */
export async function Footer({ locale, webProfile, routes = [], officeMapUrl }) {
  const [t, tCta, tRoute] = await Promise.all([
    getTranslations({ locale, namespace: "client.footer" }),
    getTranslations({ locale, namespace: "client.home_page.cta" }),
    getTranslations({ locale, namespace: "client.route_show" }),
  ]);
  const brandTitle = webProfile.title || "King Express Bus";
  const brandLogo =
    webProfile.logo_url || "/assets/client/images/web-information/logo.jpg";
  const contactNumbers = getContactNumbers(webProfile);
  const showPhone =
    webProfile.phone &&
    !contactNumbers.some((c) => isSamePhone(c.number, webProfile.phone));
  const routesHref = localePath(locale, CLIENT_ROUTES.routesIndex);
  const contactHref = localePath(locale, CLIENT_ROUTES.contact);
  const aboutHref = localePath(locale, CLIENT_ROUTES.about);

  const popularRoutes = [...routes]
    .filter((route) => route.slug)
    .sort((a, b) => b.priority - a.priority)
    .slice(0, FOOTER_POPULAR_ROUTES);
  const addressMapUrl = officeMapUrl ?? googleMapsSearchUrl(brandTitle, webProfile.address);

  const links = [
    { label: t("links.intro"), href: aboutHref },
    { label: t("links.contact"), href: contactHref },
    { label: t("support_links.cancellation"), href: `${contactHref}#faq` },
    { label: t("links.photo_credits"), href: localePath(locale, CLIENT_ROUTES.photoCredits) },
    webProfile.facebook_url && {
      label: "Facebook",
      href: webProfile.facebook_url,
      external: true,
    },
    webProfile.zalo_url && {
      label: "Zalo",
      href: webProfile.zalo_url,
      external: true,
    },
  ].filter(Boolean);

  return (
    <footer>
      {/* Yellow band (hidden on checkout pages) */}
      <FooterCtaGate>
        <div className="bg-brand-500 text-ink">
          <div className="ksb-container flex flex-wrap items-center justify-between gap-x-10 gap-y-5 py-8">
            <h2 className="ksb-heading-md">{tCta("title")}</h2>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              {contactNumbers.map((contact) => (
                <ContactNumberLink
                  key={contact.key}
                  contact={contact}
                  className="inline-flex min-h-[44px] items-center gap-2 underline-offset-4 hover:underline"
                />
              ))}
              <Link href={routesHref} className="ksb-btn-primary">
                {tCta("primary_button")}
              </Link>
            </div>
          </div>
        </div>
      </FooterCtaGate>

      <div className="ksb-footer ksb-on-dark">
        <div className="ksb-container grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1.6fr_0.8fr]">
          <div>
            <Link
              href={localePath(locale, CLIENT_ROUTES.home)}
              className="inline-flex items-center gap-3"
            >
              <Image
                src={brandLogo}
                alt=""
                width={56}
                height={56}
                className="h-14 w-14 object-cover"
              />
              <span className="font-display text-3xl font-bold">
                {brandTitle.split(/\s[-–|]\s/)[0]}
              </span>
            </Link>
            <ul className="mt-5 space-y-1">
              {contactNumbers.map((contact) => (
                <li key={contact.key}>
                  <ContactNumberLink
                    contact={contact}
                    className="ksb-footer-link gap-2"
                    numberClassName="text-white"
                  />
                </li>
              ))}
              {showPhone ? (
                <li>
                  <a href={telHref(webProfile.phone)} className="ksb-footer-link">
                    {t("phone_label")}: {webProfile.phone}
                  </a>
                </li>
              ) : null}
              {webProfile.email ? (
                <li>
                  <a
                    href={`mailto:${webProfile.email}`}
                    className="ksb-footer-link break-all"
                  >
                    {webProfile.email}
                  </a>
                </li>
              ) : null}
              {webProfile.address ? (
                <li>
                  {addressMapUrl ? (
                    <a
                      href={addressMapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ksb-footer-link"
                    >
                      {webProfile.address}
                    </a>
                  ) : (
                    <span className="text-white/80">{webProfile.address}</span>
                  )}
                </li>
              ) : null}
            </ul>
          </div>

          {popularRoutes.length > 0 ? (
            <nav aria-label={t("popular_routes")}>
              <h3 className="ksb-heading-sm mb-3">{t("popular_routes")}</h3>
              <ul className="gap-x-8 sm:columns-2">
                {popularRoutes.map((route) => (
                  <li key={route.id}>
                    <Link href={`${routesHref}/${route.slug}`} className="ksb-footer-link">
                      {tRoute("h1", { name: route.name })}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}

          <ul>
            {links.map((link) => (
              <li key={link.label}>
                <a
                  href={link.href}
                  className="ksb-footer-link"
                  {...(link.external
                    ? { target: "_blank", rel: "noopener noreferrer" }
                    : {})}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <p className="ksb-container pb-8 text-sm text-white/70">
          © {new Date().getFullYear()} {brandTitle}. {t("rights")}
        </p>
      </div>
    </footer>
  );
}
