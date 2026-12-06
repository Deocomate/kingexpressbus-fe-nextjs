import "server-only";
import { headers } from "next/headers";

/**
 * Headers that let the API rate-limit an SSR call per end user instead of
 * per Next.js server. The API trusts X-Client-IP only alongside a matching
 * INTERNAL_API_TOKEN (server-only env, never shipped to the browser).
 *
 * Calling this makes the page dynamic, so use it only on per-request pages
 * (payment redirects), not on cached catalog fetches.
 */
export async function forwardedClientHeaders() {
  const token = process.env.INTERNAL_API_TOKEN;
  if (!token) return {};
  const h = await headers();
  // The site is proxied by Cloudflare, which sets CF-Connecting-IP to the
  // real client; fall back to Traefik's X-Real-Ip when not behind it.
  const ip = h.get("cf-connecting-ip") || h.get("x-real-ip") || "";
  return ip
    ? { "X-Internal-Token": token, "X-Client-IP": ip }
    : { "X-Internal-Token": token };
}
