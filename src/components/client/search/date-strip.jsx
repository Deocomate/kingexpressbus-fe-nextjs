import Link from "next/link";
import { cn } from "@/utils/cn";

const DAYS_SHOWN = 7;

function addDays(iso, days) {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().slice(0, 10);
}

/**
 * Horizontal day picker under the route hero: one tap switches the search
 * date without reopening the calendar. Starts up to 3 days before the
 * selected date but never before today.
 */
export function DateStrip({ selectedDate, today, locale, hrefFor }) {
  const offset = Math.min(3, daysBetween(today, selectedDate));
  const start = addDays(selectedDate, -Math.max(0, offset));
  const intlLocale = locale === "en" ? "en-US" : "vi-VN";
  const weekday = new Intl.DateTimeFormat(intlLocale, {
    weekday: "short",
    timeZone: "UTC",
  });
  const dayMonth = new Intl.DateTimeFormat(intlLocale, {
    day: "2-digit",
    month: "2-digit",
    timeZone: "UTC",
  });

  const days = Array.from({ length: DAYS_SHOWN }, (_, i) => addDays(start, i));

  return (
    <nav aria-label="Dates" className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <ol className="flex min-w-max gap-2">
        {days.map((iso) => {
          const date = new Date(`${iso}T00:00:00Z`);
          const active = iso === selectedDate;
          return (
            <li key={iso}>
              <Link
                href={hrefFor(iso)}
                aria-current={active ? "date" : undefined}
                className={cn(
                  "flex min-w-[4.75rem] flex-col items-center rounded-xl border px-3 py-2 text-center transition",
                  active
                    ? "border-ink bg-ink text-white shadow-card"
                    : "border-line bg-surface text-ink hover:border-line-strong hover:bg-panel",
                )}
              >
                <span
                  className={cn(
                    "text-[11px] font-semibold uppercase tracking-wide",
                    active ? "text-brand-400" : "text-muted",
                  )}
                >
                  {weekday.format(date)}
                </span>
                <span className="font-numeric text-sm font-extrabold tabular-nums">
                  {dayMonth.format(date)}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function daysBetween(fromIso, toIso) {
  const from = Date.parse(`${fromIso}T00:00:00Z`);
  const to = Date.parse(`${toIso}T00:00:00Z`);
  if (Number.isNaN(from) || Number.isNaN(to)) return 0;
  return Math.round((to - from) / 86400000);
}
