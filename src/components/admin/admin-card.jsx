"use client";

import { cn } from "@/utils/cn";

export function AdminCard({
  title,
  description,
  actions,
  children,
  className,
  bodyClassName,
}) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-admin-lg border border-admin-border bg-admin-surface shadow-xs",
        className,
      )}
    >
      {title ? (
        <div className="flex items-center justify-between gap-3 border-b border-admin-border px-5 py-4">
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-admin-ink">{title}</h3>
            {description ? (
              <p className="mt-0.5 text-xs text-admin-muted">{description}</p>
            ) : null}
          </div>
          {actions ? (
            <div className="flex shrink-0 items-center gap-2">{actions}</div>
          ) : null}
        </div>
      ) : null}
      <div className={cn("p-5", bodyClassName)}>{children}</div>
    </div>
  );
}
