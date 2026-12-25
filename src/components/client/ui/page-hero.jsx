import { Photo } from "@/components/client/photos/photo";
import { cn } from "@/utils/cn";
import { Breadcrumbs } from "@/components/client/ui/breadcrumbs";

/**
 * Page opener: a flat yellow field with the title, and the photo beside it
 * rather than under it. `children` (the search bar) straddles the lower edge.
 * With a search bar, phones skip the photo so the form is on the first screen.
 * `aside` sits next to the title, e.g. a km stone.
 */
export function PageHero({
  title,
  description,
  image,
  imageAlt = "",
  breadcrumbs,
  aside,
  children,
  size = "md",
}) {
  return (
    <section className="ksb-hero">
      <div className="relative">
        {image ? (
          <div
            className={cn(
              "relative lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-[44%]",
              size === "lg" && !children ? "h-52 sm:h-72" : "hidden lg:block",
            )}
          >
            <Photo
              src={image}
              alt={imageAlt}
              priority
              sizes={size === "lg" && !children ? "(min-width: 1024px) 44vw, 100vw" : "(min-width: 1024px) 44vw, 1px"}
              className="object-cover"
            />
          </div>
        ) : null}
        <div className="ksb-container relative">
          <div
            className={cn(
              image && "lg:w-[56%] lg:pr-10",
              size === "lg"
                ? "py-6 lg:flex lg:min-h-[27rem] lg:flex-col lg:justify-center lg:py-14"
                : "py-6 md:py-12",
              children && "pb-6 lg:pb-16",
            )}
          >
            {breadcrumbs?.length ? (
              <Breadcrumbs items={breadcrumbs} className="mb-3 lg:mb-4" />
            ) : null}
            <div className="flex items-center gap-5 md:gap-7">
              {aside}
              <div className="min-w-0">
                <h1
                  className={cn(
                    size === "lg" ? "ksb-heading-xl" : "ksb-heading-lg",
                    children && "max-sm:text-[1.875rem] max-sm:leading-[1.08]",
                  )}
                >
                  {title}
                </h1>
                {description ? (
                  <p className="mt-3 max-w-xl text-lg leading-snug">{description}</p>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>
      {children ? (
        <div className="bg-linear-to-b from-brand-500 from-50% to-surface to-50%">
          <div className="ksb-container ksb-hero-search -mt-2">{children}</div>
        </div>
      ) : null}
    </section>
  );
}
