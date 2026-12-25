import Image from "next/image";
import { cn } from "@/utils/cn";
import { PHOTOS_PREFIX } from "@/utils/place-covers";
import { PHOTO_WIDTHS } from "@/utils/photo-widths.mjs";

/**
 * Photo filling its positioned parent. Scenery photos are served from sizes
 * made ahead of time: the on-demand resizer of Next.js can leave a size hanging
 * for everyone when a visitor leaves while the server is busy. Other pictures
 * (admin uploads, buses) still go through next/image.
 */
export function Photo({ src, alt = "", sizes, priority = false, className }) {
  if (!src.startsWith(PHOTOS_PREFIX)) {
    return (
      <Image src={src} alt={alt} fill priority={priority} sizes={sizes} className={className} />
    );
  }
  const base = src.replace(/\.jpg$/, "");
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      sizes={sizes}
      srcSet={PHOTO_WIDTHS.map((width) => `${base}-${width}.webp ${width}w`).join(", ")}
      src={src}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      className={cn("absolute inset-0 h-full w-full", className)}
    />
  );
}
