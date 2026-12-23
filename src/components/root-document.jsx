import {
  DEFAULT_OG_IMAGE,
  SITE_NAME,
  getSiteUrl,
  toAbsoluteUrl,
} from "@/lib/seo";
import "@/app/globals.css";

/*
 * The app has several root layouts (client [locale], admin, bare SePay
 * pages) instead of one app/layout. Each renders <RootDocument> with a
 * static `lang`, so no layout needs request headers and pages can be
 * statically rendered / ISR-cached.
 */

const siteUrl = getSiteUrl();
const defaultDescription =
  "King Express Bus — premium intercity coach, hotel, and Sa Pa tours.";

export const rootMetadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: SITE_NAME,
    template: `%s | ${SITE_NAME}`,
  },
  description: defaultDescription,
  icons: {
    icon: "/assets/client/icons/logo.ico",
  },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: SITE_NAME,
    description: defaultDescription,
    url: siteUrl,
    images: [{ url: toAbsoluteUrl(DEFAULT_OG_IMAGE) }],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description: defaultDescription,
    images: [toAbsoluteUrl(DEFAULT_OG_IMAGE)],
  },
};

export const rootViewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1B1455",
};

/** `client` turns on the customer look (faces, radii); admin leaves it off. */
export function RootDocument({ lang, client = false, children }) {
  return (
    <html lang={lang} data-scroll-behavior="smooth" suppressHydrationWarning>
      <body
        className={`antialiased bg-page text-ink font-sans ${client ? "client-ui" : ""}`}
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
