import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Photo } from "@/components/client/photos/photo";

const FALLBACK_IMAGE = "/assets/client/images/city_imgs/sapa.jpg";

/**
 * Listing row for hotels and tours: a large photo and plain text beside it,
 * no frame around the pair.
 */
export function MediaCard({
  href,
  image,
  title,
  description,
  meta,
  footer,
  ctaLabel,
  priority = false,
}) {
  return (
    <Link
      href={href}
      className="group grid gap-5 border-b border-line py-8 first:pt-0 last:border-0 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] md:gap-10"
    >
      <div className="relative aspect-[3/2] w-full overflow-hidden bg-panel">
        <Photo
          src={image || FALLBACK_IMAGE}
          alt={title}
          priority={priority}
          sizes="(min-width: 768px) 55vw, 100vw"
          className="object-cover"
        />
      </div>
      <div className="flex flex-col justify-center gap-3">
        <h2 className="ksb-heading-md decoration-brand-500 decoration-4 underline-offset-8 group-hover:underline">
          {title}
        </h2>
        {meta ? <div className="text-muted">{meta}</div> : null}
        {description ? <p className="line-clamp-3 max-w-prose">{description}</p> : null}
        <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-3">
          {footer}
          {ctaLabel ? (
            <span className="ksb-link">
              {ctaLabel}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  );
}
