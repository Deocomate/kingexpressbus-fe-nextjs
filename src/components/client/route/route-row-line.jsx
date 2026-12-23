"use client";
import { useLinkStatus } from "next/link";
import { cn } from "@/utils/cn";

/**
 * Yellow line that runs along the lower rule of a route row when it is pointed
 * at or focused, and keeps running while the page it opens is loading, which
 * is what touch screens see. Must sit inside a `group relative` <Link>.
 */
export function RouteRowLine() {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden="true"
      className={cn("ksb-row-line", pending && "ksb-row-line--pending")}
    />
  );
}
