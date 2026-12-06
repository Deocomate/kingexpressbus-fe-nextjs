import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.js");

// Admin CSP: Next.js App Router needs inline hydration scripts. Without a
// per-request nonce + force-dynamic pipeline, script-src must allow
// 'unsafe-inline'. We still block third-party script CDNs (no jsDelivr).
// Client portal has no CSP header (unchanged).
const apiOrigin = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
const isDev = process.env.NODE_ENV === "development";
const ADMIN_CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: " + apiOrigin,
  "font-src 'self'",
  "connect-src 'self' " + apiOrigin + (isDev ? " ws: wss:" : ""),
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

let parsedApiUrl;
try {
  parsedApiUrl = new URL(apiOrigin);
} catch {
  parsedApiUrl = new URL("http://localhost:8000");
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  images: {
    formats: ["image/avif", "image/webp"],
    // Optimized variants are keyed by source URL; uploads get new URLs, so a
    // week of browser/server caching is safe and spares the resize CPU.
    minimumCacheTTL: 604800,
    deviceSizes: [360, 390, 414, 640, 768, 1024, 1280, 1536, 1920],
    remotePatterns: [
      {
        protocol: parsedApiUrl.protocol.replace(":", "") || "http",
        hostname: parsedApiUrl.hostname || "localhost",
        port: parsedApiUrl.port || undefined,
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "**.kingexpressbus.com",
        pathname: "/**",
      },
      {
        protocol: "http",
        hostname: "localhost",
        pathname: "/**",
      },
      {
        protocol: "http",
        hostname: "127.0.0.1",
        pathname: "/**",
      },
    ],
  },
  async headers() {
    const adminCspHeader = {
      key: "Content-Security-Policy",
      value: ADMIN_CSP,
    };
    return [
      // Files in public/assets have no build hash: cache for a day at the
      // browser and Cloudflare edge, then revalidate in the background.
      {
        source: "/assets/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=604800",
          },
        ],
      },
      { source: "/quan-tri", headers: [adminCspHeader] },
      { source: "/quan-tri/:path*", headers: [adminCspHeader] },
    ];
  },
};

export default withNextIntl(nextConfig);
