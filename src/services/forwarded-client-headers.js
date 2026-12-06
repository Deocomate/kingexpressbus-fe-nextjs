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
  // Traefik overwrites X-Real-Ip with the peer address; the right-most
  // X-Forwarded-For entry is the one our proxy appended.
  const ip =
    h.get("x-real-ip") ||
    (h.get("x-forwarded-for") || "").split(",").pop().trim();
  return ip
    ? { "X-Internal-Token": token, "X-Client-IP": ip }
    : { "X-Internal-Token": token };
}
