import { cn } from "@/utils/cn";

/**
 * Icon + title + short description. `variant="card"` wraps it in a panel,
 * `variant="glass"` is for dark heroes, `variant="plain"` has no frame.
 */
export function IconFeature({
  icon: Icon,
  title,
  description,
  variant = "card",
  className,
}) {
  const glass = variant === "glass";
  return (
    <div
      className={cn(
        "flex items-start gap-3.5",
        variant === "card" && "ksb-panel p-5",
        glass && "ksb-trust-item",
        className,
      )}
    >
      <span className={cn("ksb-icon-tile", glass && "ksb-icon-tile--dark")}>
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className={cn("text-sm font-bold", glass ? "text-white" : "text-ink")}>
          {title}
        </p>
        {description ? (
          <p
            className={cn(
              "mt-1 text-sm leading-6",
              glass ? "text-white/70" : "text-muted",
            )}
          >
            {description}
          </p>
        ) : null}
      </div>
    </div>
  );
}
