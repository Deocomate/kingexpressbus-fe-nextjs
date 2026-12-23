import Link from "next/link";
import { cn } from "@/utils/cn";

const DAYS_SHOWN = 14;
// Two at most, so the chosen day is on screen on the narrowest phone.
const DAYS_BEFORE = 2;

function addDays(iso, days) {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().slice(0, 10);
}

/**
 * Horizontal day picker under the route hero: one tap switches the search
 * date without reopening the calendar. Starts up to two days before the
 * selected date but never before today.
 */
export function DateStrip({ selectedDate, today, locale, hrefFor }) {
  const offset = Math.min(DAYS_BEFORE, daysBetween(today, selectedDate));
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
    <nav aria-label="Dates" className="ksb-scroll-row">
      <ol className="flex min-w-max gap-1 border-b border-line lg:min-w-full">
        {days.map((iso) => {
          const date = new Date(`${iso}T00:00:00Z`);
          const active = iso === selectedDate;
          return (
            <li key={iso}>
              <Link
                href={hrefFor(iso)}
                aria-current={active ? "date" : undefined}
                className={cn(
                  "flex min-w-[5rem] flex-col items-center border-b-4 px-3 py-2 text-center transition-colors",
                  active
                    ? "border-brand-500 bg-brand-100"
                    : "border-transparent hover:bg-brand-50",
                )}
              >
                <span className="text-sm text-muted">
                  {weekday.format(date)}
                </span>
                <span className="ksb-time text-xl leading-tight">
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
