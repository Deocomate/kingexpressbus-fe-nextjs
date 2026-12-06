import createMiddleware from "next-intl/middleware";
import { NextResponse } from "next/server";
import { routing } from "./i18n/routing";

const intlMiddleware = createMiddleware(routing);

// The previous PHP site served images from /img.php; those URLs are still
// requested by search engines and old embeds. There is no new equivalent, so
// answer 410 Gone (tells crawlers to drop them) without rendering a 404 page.
// The full URL is logged so mappable query patterns can be redirected later.
function legacyImageGone(request) {
  console.info(`[legacy] ${request.nextUrl.pathname}${request.nextUrl.search}`);
  return new NextResponse(null, {
    status: 410,
    headers: { "Cache-Control": "public, max-age=86400" },
  });
}

export default function middleware(request) {
  const { pathname } = request.nextUrl;

  if (pathname === "/img.php") {
    return legacyImageGone(request);
  }

  // Admin + SePay merchant-return paths stay unprefixed (fixed URLs
  // configured at the SePay integration/merchant level; only the redirect
  // and gateway-return pages — not /dat-ve create/success/status).
  if (
    pathname.startsWith("/quan-tri") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/assets") ||
    pathname.startsWith("/dat-ve/chuyen-huong-sepay") ||
    pathname.startsWith("/dat-ve/sepay")
  ) {
    return NextResponse.next();
  }

  return intlMiddleware(request);
}

export const config = {
  matcher: ["/((?!_next|.*\\..*).*)", "/img.php"],
};
