import { cn } from "@/utils/cn";

/**
 * Eyebrow + title + optional description and action (e.g. "View all" link).
 * Used at the top of every content section so headings stay consistent.
 */
export function SectionHeader({
  eyebrow,
  title,
  description,
  action,
  align = "left",
  tone = "light",
  as: Heading = "h2",
  className,
}) {
  const dark = tone === "dark";
  const centered = align === "center";
  return (
    <div
      className={cn(
        "mb-8 flex flex-col gap-4 md:mb-10",
        centered ? "items-center text-center" : "md:flex-row md:items-end md:justify-between",
        className,
      )}
    >
      <div className={cn("max-w-2xl", centered && "mx-auto")}>
        {eyebrow ? (
          <p className={cn("ksb-eyebrow", dark && "text-brand-400")}>{eyebrow}</p>
        ) : null}
        <Heading
          className={cn(
            "ksb-heading-md mt-3",
            dark ? "text-white" : "text-ink",
          )}
        >
          {title}
        </Heading>
        {description ? (
          <p
            className={cn(
              "mt-3 text-base leading-7",
              dark ? "text-white/70" : "text-muted",
            )}
          >
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
