"use client";

import { DayPicker } from "react-day-picker";
import { vi } from "date-fns/locale";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/utils/cn";

const ADMIN_CLASSNAMES = {
  root: "p-2 bg-white select-none",
  months: "relative flex flex-col gap-3",
  month: "space-y-2 w-full",
  nav: "flex items-center justify-between absolute top-0 inset-x-0 h-8 px-1 pointer-events-none z-10",
  button_previous:
    "pointer-events-auto inline-flex items-center justify-center size-7 rounded-admin-sm border border-line bg-white text-admin-ink/70 hover:text-admin-ink hover:bg-admin-accent-soft shadow-xs transition active:scale-95 disabled:opacity-30 disabled:pointer-events-none cursor-pointer",
  button_next:
    "pointer-events-auto inline-flex items-center justify-center size-7 rounded-admin-sm border border-line bg-white text-admin-ink/70 hover:text-admin-ink hover:bg-admin-accent-soft shadow-xs transition active:scale-95 disabled:opacity-30 disabled:pointer-events-none cursor-pointer",
  month_caption: "flex items-center justify-center h-8 px-8 relative select-none",
  caption_label: "text-xs font-bold text-admin-ink tracking-wide capitalize select-none",
  month_grid: "w-full border-collapse",
  weekdays: "grid grid-cols-7 mb-1 text-center",
  weekday:
    "h-7 flex items-center justify-center text-[0.65rem] font-bold uppercase tracking-wider text-admin-muted select-none",
  weeks: "space-y-0.5",
  week: "grid grid-cols-7 text-center",
  day: "relative p-0 flex items-center justify-center text-xs",
  day_button:
    "size-7 rounded-admin-sm font-normal text-admin-ink transition-colors flex items-center justify-center hover:bg-admin-accent-soft hover:text-admin-accent focus:bg-admin-accent-soft aria-selected:opacity-100 cursor-pointer disabled:cursor-not-allowed",
  selected:
    "[&>button]:bg-admin-accent [&>button]:text-admin-accent-fg [&>button]:hover:bg-admin-accent [&>button]:hover:text-admin-accent-fg [&>button]:focus:bg-admin-accent [&>button]:font-bold",
  today:
    "[&>button]:bg-admin-accent-soft [&>button]:text-admin-accent [&>button]:font-bold [&>button]:ring-1 [&>button]:ring-admin-accent/40",
  outside: "text-admin-muted-fg opacity-40 [&>button]:text-admin-muted-fg",
  disabled:
    "text-admin-muted-fg opacity-30 cursor-not-allowed pointer-events-none [&>button]:pointer-events-none",
  range_middle:
    "bg-admin-accent-soft [&>button]:bg-transparent [&>button]:text-admin-ink [&>button]:rounded-none",
  hidden: "invisible",
};

const CLIENT_CLASSNAMES = {
  root: "p-3 bg-white select-none",
  months: "relative flex flex-col sm:flex-row gap-6",
  month: "space-y-3 w-full",
  nav: "flex items-center justify-between absolute top-0 inset-x-0 h-10 px-1 pointer-events-none z-10",
  button_previous:
    "pointer-events-auto inline-flex items-center justify-center size-8 rounded-md border border-line bg-surface text-ink/75 hover:text-ink hover:bg-panel shadow-xs transition active:scale-95 disabled:opacity-20 disabled:pointer-events-none cursor-pointer",
  button_next:
    "pointer-events-auto inline-flex items-center justify-center size-8 rounded-md border border-line bg-surface text-ink/75 hover:text-ink hover:bg-panel shadow-xs transition active:scale-95 disabled:opacity-20 disabled:pointer-events-none cursor-pointer",
  month_caption: "flex items-center justify-center h-10 px-10 relative select-none",
  caption_label: "text-sm font-bold text-ink tracking-wide capitalize select-none",
  month_grid: "w-full border-collapse",
  weekdays: "grid grid-cols-7 mb-1.5 text-center",
  weekday:
    "h-8 flex items-center justify-center text-[11px] font-bold uppercase tracking-wider text-muted select-none",
  weeks: "space-y-1",
  week: "grid grid-cols-7 text-center",
  day: "relative p-0 flex items-center justify-center text-sm",
  day_button:
    "size-9 sm:size-10 rounded-md font-medium text-ink transition-all flex items-center justify-center hover:bg-brand-100 hover:text-brand-900 active:scale-95 cursor-pointer disabled:cursor-not-allowed",
  selected:
    "[&>button]:bg-brand-500 [&>button]:text-ink [&>button]:font-bold [&>button]:hover:bg-brand-400 [&>button]:focus:bg-brand-500 [&>button]:shadow-xs",
  today:
    "[&>button]:font-extrabold [&>button]:text-brand-800 [&>button]:ring-2 [&>button]:ring-brand-400/80 [&>button]:bg-brand-50/70",
  outside: "text-slate-300 opacity-40 [&>button]:text-slate-300",
  disabled:
    "text-slate-300 opacity-30 cursor-not-allowed pointer-events-none [&>button]:pointer-events-none",
  range_start:
    "bg-brand-100 rounded-l-md [&>button]:bg-brand-500 [&>button]:text-ink [&>button]:font-bold [&>button]:rounded-l-md",
  range_end:
    "bg-brand-100 rounded-r-md [&>button]:bg-brand-500 [&>button]:text-ink [&>button]:font-bold [&>button]:rounded-r-md",
  range_middle:
    "bg-brand-100 [&>button]:bg-transparent [&>button]:text-brand-900 [&>button]:font-semibold [&>button]:rounded-none [&>button]:hover:bg-brand-200",
  hidden: "invisible",
};

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  tone = "admin",
  locale = vi,
  ...props
}) {
  const baseClassNames = tone === "client" ? CLIENT_CLASSNAMES : ADMIN_CLASSNAMES;

  return (
    <DayPicker
      locale={locale}
      showOutsideDays={showOutsideDays}
      className={cn("p-1", className)}
      classNames={{
        ...baseClassNames,
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation, className: chevronClass }) =>
          orientation === "left" ? (
            <ChevronLeft className={cn("size-4 shrink-0", chevronClass)} />
          ) : (
            <ChevronRight className={cn("size-4 shrink-0", chevronClass)} />
          ),
      }}
      {...props}
    />
  );
}

export { Calendar };
