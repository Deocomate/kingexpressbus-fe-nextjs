import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/utils/cn";

/**
 * Breadcrumb trail. The last item is the current page and renders as text.
 * `tone="dark"` is for use on top of navy heroes.
 */
export function Breadcrumbs({ items, tone = "light", className }) {
  const dark = tone === "dark";
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className="flex flex-wrap items-center gap-1.5 text-sm">
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <li key={`${item.label}-${index}`} className="inline-flex items-center gap-1.5">
              {last || !item.href ? (
                <span
                  aria-current={last ? "page" : undefined}
                  className={cn(
                    "line-clamp-1 font-semibold",
                    dark ? "text-white" : "text-ink",
                  )}
                >
                  {item.label}
                </span>
              ) : (
                <Link
                  href={item.href}
                  className={cn(
                    "transition-colors",
                    dark
                      ? "text-white/60 hover:text-white"
                      : "text-muted hover:text-ink",
                  )}
                >
                  {item.label}
                </Link>
              )}
              {!last ? (
                <ChevronRight
                  className={cn("h-3.5 w-3.5", dark ? "text-white/40" : "text-line-strong")}
                  aria-hidden="true"
                />
              ) : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
