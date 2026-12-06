import { cn } from "@/utils/cn";
import { Breadcrumbs } from "@/components/client/ui/breadcrumbs";

const DEFAULT_IMAGE = "/assets/client/images/city_imgs/sapa.jpg";

/**
 * Dark navy page banner shared by every client page that opens with a hero.
 * `children` renders below the copy (search bar, filters, CTA row) and may
 * overflow the hero, so the section stays `overflow-visible`.
 */
export function PageHero({
  eyebrow,
  title,
  description,
  image = DEFAULT_IMAGE,
  breadcrumbs,
  meta,
  children,
  size = "md",
  className,
}) {
  return (
    <section
      className={cn(
        "ksb-hero relative z-elevated overflow-visible text-white",
        className,
      )}
    >
      <div className="ksb-hero-media-wrapper">
        {image ? (
          <div
            className="ksb-hero-media"
            style={{ backgroundImage: `url('${image}')` }}
          />
        ) : null}
        <div
          className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-500/20 blur-3xl"
          aria-hidden="true"
        />
      </div>
      <div
        className={cn(
          "ksb-container relative",
          size === "lg" ? "py-14 md:py-20 lg:py-24" : "py-10 md:py-14",
        )}
      >
        {breadcrumbs?.length ? (
          <Breadcrumbs items={breadcrumbs} tone="dark" className="mb-5" />
        ) : null}
        <div className="max-w-3xl">
          {eyebrow ? (
            <p className="ksb-eyebrow text-brand-400">{eyebrow}</p>
          ) : null}
          <h1
            className={cn(
              "mt-3 text-balance font-display font-extrabold leading-[1.1] tracking-tight",
              size === "lg"
                ? "text-4xl sm:text-5xl lg:text-6xl"
                : "text-3xl sm:text-4xl lg:text-5xl",
            )}
          >
            {title}
          </h1>
          {description ? (
            <p className="mt-4 max-w-2xl text-base leading-7 text-white/75 md:text-lg md:leading-8">
              {description}
            </p>
          ) : null}
          {meta ? <div className="mt-5 flex flex-wrap gap-2">{meta}</div> : null}
        </div>
        {children ? <div className="ksb-hero-search mt-8">{children}</div> : null}
      </div>
    </section>
  );
}

/** Small translucent pill for hero meta rows (updated-at, trust notes...). */
export function HeroChip({ icon: Icon, children }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur">
      {Icon ? <Icon className="h-3.5 w-3.5 text-brand-400" aria-hidden="true" /> : null}
      {children}
    </span>
  );
}
