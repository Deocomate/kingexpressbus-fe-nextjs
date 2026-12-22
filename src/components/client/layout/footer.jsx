import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import {
  ArrowRight,
  Headset,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";
import {
  ContactNumberIcon,
  ContactNumberLink,
  WhatsAppIcon,
  contactLinkProps,
} from "@/components/client/ui/contact-number";
import { FooterCtaGate } from "@/components/client/layout/footer-cta-gate";
import { CLIENT_ROUTES, localePath } from "@/services/client-routes";
import { googleMapsSearchUrl } from "@/lib/seo/route-seo";
import {
  getContactNumbers,
  isSamePhone,
  telHref,
  whatsappHref,
} from "@/utils/contact-numbers";

const FOOTER_POPULAR_ROUTES = 6;

/** Site footer: booking CTA band, brand + link columns, legal row. */
export async function Footer({ locale, webProfile, routes = [] }) {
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
  const addressMapUrl = googleMapsSearchUrl(brandTitle, webProfile.address);

  const columns = [
    {
      heading: t("about"),
      links: [
        { label: t("links.intro"), href: aboutHref },
        { label: t("links.routes"), href: routesHref },
        { label: t("links.contact"), href: contactHref },
      ],
    },
    {
      heading: t("support"),
      links: [
        { label: t("support_links.cancellation"), href: `${aboutHref}#faq` },
        { label: t("support_links.terms"), href: aboutHref },
        { label: t("support_links.privacy"), href: aboutHref },
      ],
    },
    popularRoutes.length > 0 && {
      heading: t("popular_routes"),
      links: popularRoutes.map((route) => ({
        label: tRoute("h1", { name: route.name }),
        href: `${routesHref}/${route.slug}`,
      })),
    },
  ].filter(Boolean);

  const socials = [
    webProfile.facebook_url && {
      label: "Facebook",
      href: webProfile.facebook_url,
      icon: <FacebookIcon className="h-4 w-4" />,
      external: true,
    },
    webProfile.zalo_url && {
      label: "Zalo",
      href: webProfile.zalo_url,
      icon: <MessageCircle className="h-4 w-4" aria-hidden="true" />,
      external: true,
    },
    webProfile.whatsapp && {
      label: "WhatsApp",
      href: whatsappHref(webProfile.whatsapp),
      icon: <WhatsAppIcon className="h-4 w-4" />,
      external: true,
    },
    webProfile.email && {
      label: "Email",
      href: `mailto:${webProfile.email}`,
      icon: <Mail className="h-4 w-4" aria-hidden="true" />,
    },
  ].filter(Boolean);

  return (
    <footer className="ksb-footer">
      {/* CTA band (hidden on checkout pages) */}
      <FooterCtaGate>
        <div className="ksb-container pt-12 md:pt-16">
          <div className="relative overflow-hidden rounded-hero bg-brand-500 px-6 py-8 text-ink md:px-10 md:py-10">
            <div
              className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/30 blur-2xl"
              aria-hidden="true"
            />
            <div className="relative grid items-center gap-6 lg:grid-cols-[1fr_auto]">
              <div>
                <h2 className="text-balance font-display text-2xl font-extrabold leading-tight md:text-3xl">
                  {tCta("title")}
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-ink/75 md:text-base">
                  {tCta("description")}
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link href={routesHref} className="ksb-btn-dark px-6 text-sm">
                  {tCta("primary_button")}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                {contactNumbers.length > 0 ? (
                  contactNumbers.map((contact) => (
                    <ContactNumberLink
                      key={contact.key}
                      contact={contact}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-control border border-ink/15 bg-white/60 px-5 text-sm font-medium text-ink transition hover:bg-white"
                    />
                  ))
                ) : (
                  <Link
                    href={contactHref}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-control border border-ink/15 bg-white/60 px-5 text-sm font-bold text-ink transition hover:bg-white"
                  >
                    <Headset className="h-4 w-4" aria-hidden="true" />
                    {tCta("secondary_button")}
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </FooterCtaGate>

      <div className="ksb-container py-12 md:py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.3fr_0.8fr_0.8fr_1.1fr_1.2fr]">
          <div>
            <Link
              href={localePath(locale, CLIENT_ROUTES.home)}
              className="inline-flex items-center gap-3"
            >
              <Image
                src={brandLogo}
                alt={brandTitle}
                width={48}
                height={48}
                className="h-12 w-12 rounded-xl object-cover ring-1 ring-white/15"
              />
              <span className="text-lg font-extrabold tracking-tight text-white">
                {brandTitle.split(/\s[-–|]\s/)[0]}
              </span>
            </Link>
            <p className="ksb-footer-text mt-4 max-w-sm">
              {webProfile.description ?? t("default_description")}
            </p>
            {socials.length ? (
              <div className="mt-5 flex items-center gap-2">
                {socials.map((social) => (
                  <a
                    key={social.label}
                    href={social.href}
                    aria-label={social.label}
                    className="ksb-footer-social"
                    {...(social.external
                      ? { target: "_blank", rel: "noopener noreferrer" }
                      : {})}
                  >
                    {social.icon}
                  </a>
                ))}
              </div>
            ) : null}
          </div>

          {columns.map((column) => (
            <div key={column.heading}>
              <h3 className="ksb-footer-heading">{column.heading}</h3>
              <ul className="space-y-3">
                {column.links.map((link) => (
                  <li key={`${link.href}-${link.label}`}>
                    <Link href={link.href} className="ksb-footer-link">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div>
            <h3 className="ksb-footer-heading">{t("contact")}</h3>
            <ul className="space-y-3.5 text-sm text-white/70">
              {contactNumbers.map((contact) => (
                <li key={contact.key} className="flex items-start gap-3">
                  <ContactNumberIcon
                    contact={contact}
                    className="ksb-footer-contact-icon"
                  />
                  <span>
                    <span className="block text-xs text-white/50">
                      {contact.label}
                    </span>
                    <a
                      {...contactLinkProps(contact)}
                      className="ksb-footer-hotline text-lg"
                    >
                      {contact.number}
                    </a>
                  </span>
                </li>
              ))}
              {showPhone ? (
                <li className="flex items-start gap-3">
                  <Phone
                    className="ksb-footer-contact-icon"
                    aria-hidden="true"
                  />
                  <span>
                    <span className="block text-xs text-white/50">
                      {t("phone_label")}
                    </span>
                    <a
                      href={telHref(webProfile.phone)}
                      className="transition-colors hover:text-white"
                    >
                      {webProfile.phone}
                    </a>
                  </span>
                </li>
              ) : null}
              {webProfile.email ? (
                <li className="flex items-center gap-3">
                  <Mail
                    className="ksb-footer-contact-icon"
                    aria-hidden="true"
                  />
                  <a
                    href={`mailto:${webProfile.email}`}
                    className="break-all transition-colors hover:text-white"
                  >
                    {webProfile.email}
                  </a>
                </li>
              ) : null}
              {webProfile.address ? (
                <li className="flex items-start gap-3">
                  <MapPin
                    className="ksb-footer-contact-icon"
                    aria-hidden="true"
                  />
                  {addressMapUrl ? (
                    <a
                      href={addressMapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="leading-relaxed transition-colors hover:text-white"
                    >
                      {webProfile.address}
                    </a>
                  ) : (
                    <span className="leading-relaxed">{webProfile.address}</span>
                  )}
                </li>
              ) : null}
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="ksb-container flex flex-col gap-3 py-5 text-sm text-white/50 md:flex-row md:items-center md:justify-between">
          <p>
            © {new Date().getFullYear()} {brandTitle}. {t("rights")}
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <Link
              href={aboutHref}
              className="transition-colors hover:text-brand-400"
            >
              {t("links.intro")}
            </Link>
            <Link
              href={routesHref}
              className="transition-colors hover:text-brand-400"
            >
              {t("links.routes")}
            </Link>
            <Link
              href={contactHref}
              className="transition-colors hover:text-brand-400"
            >
              {t("links.contact")}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

// lucide-react ships no brand icons; a minimal inline glyph is kept close
// to the Facebook "f" mark instead of pulling in a brand-icon package.
function FacebookIcon({ className }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M22 12.06C22 6.51 17.52 2 12 2S2 6.51 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.91h2.54V9.85c0-2.51 1.49-3.9 3.77-3.9 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56v1.89h2.78l-.44 2.91h-2.34V22c4.78-.76 8.44-4.92 8.44-9.94Z" />
    </svg>
  );
}
