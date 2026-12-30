import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import "react-day-picker/style.css";
import { routing } from "@/i18n/routing";
import { getMenus, getWebProfile } from "@/services/client-api";
import { listOffices, listRoutes } from "@/services/booking-api";
import { CLIENT_ROUTES } from "@/services/client-routes";
import { mainOfficeUrl } from "@/utils/stop-map";
import { pickContactFields } from "@/utils/contact-numbers";
import { NavBar } from "@/components/client/layout/nav-bar";
import { Footer } from "@/components/client/layout/footer";
import { FloatingContact } from "@/components/client/layout/floating-contact";
import { RootDocument, rootMetadata, rootViewport } from "@/components/root-document";
import {
  JsonLd,
  SITE_NAME,
  buildOrganizationWebsiteJsonLd,
} from "@/lib/seo";

/**
 * Header menu: fixed pages around the DB menu tree from /public/menus. The DB
 * group that only holds routes becomes the dropdown of the fixed "routes" item,
 * so the bar never shows two entries for the same thing. Static ids are
 * negative to avoid colliding with real DB menu ids.
 */
function buildMainMenu(dynamicItems, t, routes) {
  const staticItem = (id, name, url, extra) => ({ id, name, url, children: [], ...extra });
  const isRouteGroup = (item) =>
    item.children.length > 0 && item.children.every((child) => child.type === "route");
  const priceBySlug = new Map(routes.map((route) => [route.slug, route.price_default]));
  const routeLinks = dynamicItems
    .filter(isRouteGroup)
    .flatMap((group) => group.children)
    .map((child) => ({ ...child, price: priceBySlug.get(child.url.split("/").pop()) }));
  return [
    staticItem(-1, t("home"), "/"),
    staticItem(-3, t("routes"), "/tuyen-duong", { children: routeLinks, count: routes.length }),
    staticItem(-5, t("bus_pictures"), CLIENT_ROUTES.busPictures),
    ...dynamicItems.filter((item) => !isRouteGroup(item)),
    staticItem(-2, t("about"), "/gioi-thieu"),
    staticItem(-4, t("contact"), "/lien-he"),
  ];
}

export const viewport = rootViewport;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }) {
  const { locale } = await params;
  let webProfile = {};
  try {
    webProfile = await getWebProfile();
  } catch {
    webProfile = {};
  }
  const t = await getTranslations({ locale, namespace: "client.home" });
  // Defaults only — page-level generateMetadata owns canonical / hreflang.
  return {
    ...rootMetadata,
    title: webProfile.title || t("meta.title_default") || SITE_NAME,
    description:
      webProfile.description || t("meta.description_default") || undefined,
    openGraph: {
      ...rootMetadata.openGraph,
      siteName: SITE_NAME,
      locale: locale === "en" ? "en_US" : "vi_VN",
      images: webProfile.logo_url
        ? [{ url: webProfile.logo_url }]
        : rootMetadata.openGraph.images,
    },
  };
}

export default async function ClientLocaleLayout({ children, params }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);
  const [messages, webProfile, menus, tMenu, routes, offices] = await Promise.all([
    getMessages(),
    // Chrome data must never take the whole site down when the API blips.
    getWebProfile().catch(() => ({})),
    getMenus().catch(() => []),
    getTranslations({ locale, namespace: "client.menu" }),
    listRoutes().catch(() => []),
    listOffices().catch(() => []),
  ]);
  // Photo captions are rendered on the server only; keep them out of every page.
  const clientMessages = {
    ...messages,
    client: { ...messages.client, photos: undefined },
  };
  const officeMapUrl = mainOfficeUrl(offices, webProfile.address);
  const mainMenu = buildMainMenu(menus, tMenu, routes);
  const brandTitle = webProfile.title || "King Express Bus";
  const brandLogo =
    webProfile.logo_url || "/assets/client/images/web-information/logo.jpg";
  const orgJsonLd = buildOrganizationWebsiteJsonLd(webProfile, locale, officeMapUrl);
  return (
    <RootDocument lang={locale} client>
    <NextIntlClientProvider messages={clientMessages}>
      <JsonLd data={orgJsonLd} />
      <div className="flex min-h-screen flex-col bg-page text-ink">
        <NavBar
          locale={locale}
          brandTitle={brandTitle}
          brandLogo={brandLogo}
          contactProfile={pickContactFields(webProfile)}
          mainMenu={mainMenu}
        />
        <div className="flex-1">{children}</div>
        <Footer locale={locale} webProfile={webProfile} routes={routes} officeMapUrl={officeMapUrl} />
        <FloatingContact locale={locale} webProfile={webProfile} />
      </div>
    </NextIntlClientProvider>
    </RootDocument>
  );
}
