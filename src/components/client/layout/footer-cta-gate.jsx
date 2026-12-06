"use client";
import { usePathname } from "next/navigation";
import { CLIENT_ROUTES } from "@/services/client-routes";

// Checkout flows (booking, payment status, success) already have one job:
// a "book now" band under them only competes with the form being filled.
const CHECKOUT_PATHS = [
  CLIENT_ROUTES.booking,
  CLIENT_ROUTES.hotelBooking,
  CLIENT_ROUTES.tourBooking,
];

function isCheckoutPath(pathname) {
  // Drop the "/{locale}" prefix before matching.
  const path = (pathname || "").replace(/^\/[^/]+/, "") || "/";
  return CHECKOUT_PATHS.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`),
  );
}

/** Renders the footer CTA band everywhere except checkout pages. */
export function FooterCtaGate({ children }) {
  const pathname = usePathname();
  return isCheckoutPath(pathname) ? null : children;
}
