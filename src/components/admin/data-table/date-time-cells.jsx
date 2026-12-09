"use client";

/**
 * Admin table cells for dates and times.
 * Order is always 24h time first, then dd/MM/yyyy, as separate visual chips
 * so the two never run together.
 */
import { parseIsoDate } from "@/utils/client-format";

const WEEKDAYS = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

const pad = (n) => String(n).padStart(2, "0");

function Empty() {
  return <span className="text-admin-muted-fg">—</span>;
}

function TimeChip({ children }) {
  return (
    <span className="inline-flex shrink-0 items-center rounded-admin-sm bg-admin-ink px-2 py-0.5 text-sm font-semibold tabular-nums tracking-wide text-white">
      {children}
    </span>
  );
}

function DateText({ date, weekday = true }) {
  return (
    <span className="inline-flex shrink-0 items-baseline gap-1.5 whitespace-nowrap tabular-nums">
      <span className="text-sm font-medium text-admin-ink">
        {pad(date.getDate())}/{pad(date.getMonth() + 1)}/{date.getFullYear()}
      </span>
      {weekday ? (
        <span className="text-xs text-admin-muted">
          {WEEKDAYS[date.getDay()]}
        </span>
      ) : null}
    </span>
  );
}

/** "YYYY-MM-DD" → dd/MM/yyyy (+ weekday). */
export function DateCell({ value, time, showWeekday = true }) {
  if (!value) return <Empty />;
  const date = parseIsoDate(typeof value === "string" ? value.slice(0, 10) : value);
  if (!date) return <span>{String(value)}</span>;
  if (!time) return <DateText date={date} weekday={showWeekday} />;
  return (
    <div className="flex items-center gap-3 whitespace-nowrap">
      <TimeChip>{String(time).slice(0, 5)}</TimeChip>
      <DateText date={date} weekday={showWeekday} />
    </div>
  );
}

/** "HH:MM[:SS]" → 24h chip. */
export function TimeCell({ value }) {
  if (!value) return <Empty />;
  return <TimeChip>{String(value).slice(0, 5)}</TimeChip>;
}

/** ISO timestamp → [HH:mm] dd/MM/yyyy. */
export function DateTimeCell({ value }) {
  if (!value) return <Empty />;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return <span>{String(value)}</span>;
  return (
    <div className="flex items-center gap-3 whitespace-nowrap">
      <TimeChip>
        {pad(d.getHours())}:{pad(d.getMinutes())}
      </TimeChip>
      <DateText date={d} weekday={false} />
    </div>
  );
}
