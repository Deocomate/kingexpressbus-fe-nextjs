import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

const FALLBACK_IMAGE = "/assets/client/images/city_imgs/sapa.jpg";

/**
 * Image-led listing card (hotels, tours...). `meta` renders under the
 * title, `footer` pins to the bottom (price / CTA row), `badge` overlays
 * the image's top-left corner.
 */
export function MediaCard({
  href,
  image,
  title,
  description,
  meta,
  footer,
  badge,
  ctaLabel,
  priority = false,
}) {
  return (
    <Link href={href} className="ksb-card group flex flex-col overflow-hidden">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-panel">
        <Image
          src={image || FALLBACK_IMAGE}
          alt={title}
          fill
          priority={priority}
          sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
          className="object-cover transition duration-500 group-hover:scale-105"
        />
        {badge ? (
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-ink shadow-xs">
            {badge}
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <h2 className="font-display text-lg font-extrabold leading-snug text-ink transition-colors group-hover:text-brand-700 md:text-xl">
          {title}
        </h2>
        {meta ? <div className="text-sm text-muted">{meta}</div> : null}
        {description ? (
          <p className="line-clamp-2 text-sm leading-6 text-muted">{description}</p>
        ) : null}
        <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-4">
          {footer ?? <span />}
          {ctaLabel ? (
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-ink transition-colors group-hover:text-brand-700">
              {ctaLabel}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  );
}
