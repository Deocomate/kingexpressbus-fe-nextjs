import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/utils/cn";

/**
 * Breadcrumb trail. The last item is the current page and renders as text; on
 * phones it is left out, since the title right below says the same.
 */
export function Breadcrumbs({ items, className }) {
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className="flex flex-wrap items-center gap-1.5 text-sm">
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <li
              key={`${item.label}-${index}`}
              className={cn("inline-flex items-center gap-1.5", last && "max-sm:hidden")}
            >
              {last || !item.href ? (
                <span
                  aria-current={last ? "page" : undefined}
                  className="line-clamp-1 font-semibold"
                >
                  {item.label}
                </span>
              ) : (
                <Link
                  href={item.href}
                  className="underline-offset-4 hover:underline"
                >
                  {item.label}
                </Link>
              )}
              {!last ? (
                <ChevronRight
                  className={cn("h-3.5 w-3.5", index === items.length - 2 && "max-sm:hidden")}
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
