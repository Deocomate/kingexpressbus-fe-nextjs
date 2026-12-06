import createMiddleware from "next-intl/middleware";
import { NextResponse } from "next/server";
import { routing } from "./i18n/routing";

const intlMiddleware = createMiddleware(routing);

export default function middleware(request) {
  const { pathname } = request.nextUrl;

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
  matcher: ["/((?!_next|.*\\..*).*)"],
};
