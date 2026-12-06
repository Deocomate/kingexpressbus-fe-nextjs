"use client";

import { cn } from "@/utils/cn";

export function FilterBar({ children, className }) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-end gap-3 border-b border-admin-border bg-admin-bg/60 px-4 py-3",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function FilterField({ label, children, className }) {
  return (
    <div className={cn("min-w-[10rem] flex-1 space-y-1", className)}>
      {label ? (
        <span className="text-[0.65rem] font-semibold uppercase tracking-[0.12em] text-admin-muted">
          {label}
        </span>
      ) : null}
      {children}
    </div>
  );
}
