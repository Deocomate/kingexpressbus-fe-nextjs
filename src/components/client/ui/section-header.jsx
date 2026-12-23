import { cn } from "@/utils/cn";

/** Section title with an optional one-line description and action link. */
export function SectionHeader({
  title,
  description,
  action,
  as: Heading = "h2",
  className,
}) {
  return (
    <div
      className={cn(
        "mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-3 md:mb-8",
        className,
      )}
    >
      <div className="max-w-2xl">
        <Heading className="ksb-heading-md">{title}</Heading>
        {description ? <p className="mt-2 text-muted">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
