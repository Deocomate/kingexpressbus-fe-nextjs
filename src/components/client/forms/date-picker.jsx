"use client";

import { forwardRef, useMemo, useState } from "react";
import { CalendarDays, X } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { ResponsiveDateSurface } from "@/components/client/forms/date-picker-sheet";
import {
  dateFnsLocaleFor,
  formatDisplayDate,
  parseIsoDate,
  toIsoDate,
} from "@/utils/client-format";
import { cn } from "@/utils/cn";

// Forwards its ref and remaining props to the inner button so Radix's
// `PopoverTrigger asChild` can anchor and dismiss against the real element.
export const DateFieldShell = forwardRef(function DateFieldShell(
  {
    icon: Icon = CalendarDays,
    label,
    valueText,
    placeholder = "Chọn ngày",
    clearable = false,
    onClear,
    open = false,
    onClick,
    disabled = false,
    variant = "default",
    className = "",
    ...rest
  },
  ref
) {
  return (
    <div className={`relative flex w-full items-center ${className}`}>
      <button
        ref={ref}
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        {...rest}
        className={cn(
          "flex h-full min-h-[48px] w-full items-center gap-3 text-left transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/30 disabled:cursor-not-allowed disabled:opacity-50",
          variant === "search"
            ? "ksb-search-field"
            : "rounded-control border border-line-strong bg-surface px-3.5 py-2.5 hover:border-ink/25",
          open && (variant === "search" ? "ksb-search-field--active" : "border-brand-600"),
        )}
      >
        <Icon className="size-5 shrink-0 text-brand-600" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          {label && (
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted">
              {label}
            </span>
          )}
          <span
            className={`block truncate text-sm font-semibold ${
              valueText ? "text-ink" : "text-muted/70"
            }`}
          >
            {valueText || placeholder}
          </span>
        </div>
      </button>
      {clearable && valueText && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClear?.();
          }}
          aria-label="Xóa ngày"
          className="absolute right-2 inline-flex size-8 items-center justify-center rounded-lg text-muted hover:bg-panel hover:text-ink"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  );
});

export function ClientDatePicker({
  value,
  onChange,
  min,
  max,
  disabled,
  label,
  locale = "vi",
  placeholder,
  clearable = false,
  title,
  variant = "default",
  className = "",
}) {
  const [open, setOpen] = useState(false);
  const selectedDate = useMemo(() => parseIsoDate(value), [value]);
  const minDate = useMemo(
    () => (typeof min === "string" ? parseIsoDate(min) : min),
    [min]
  );
  const maxDate = useMemo(
    () => (typeof max === "string" ? parseIsoDate(max) : max),
    [max]
  );
  const dateFnsLocale = dateFnsLocaleFor(locale);

  const disabledMatcher = useMemo(() => {
    const matchers = [];
    if (minDate) matchers.push({ before: minDate });
    if (maxDate) matchers.push({ after: maxDate });
    if (disabled) {
      if (typeof disabled === "function") matchers.push(disabled);
      else if (Array.isArray(disabled)) matchers.push(...disabled);
      else matchers.push(disabled);
    }
    return matchers;
  }, [minDate, maxDate, disabled]);

  function handleSelect(date) {
    if (!date) {
      onChange?.("");
    } else {
      onChange?.(toIsoDate(date));
    }
    setOpen(false);
  }

  const valueDisplay = value ? formatDisplayDate(value, locale) : "";

  return (
    <ResponsiveDateSurface
      open={open}
      onOpenChange={setOpen}
      title={title || label || "Chọn ngày"}
      trigger={
        <DateFieldShell
          label={label}
          valueText={valueDisplay}
          placeholder={placeholder}
          clearable={clearable}
          onClear={() => onChange?.("")}
          open={open}
          onClick={() => setOpen((prev) => !prev)}
          variant={variant}
          className={className}
        />
      }
    >
      <Calendar
        mode="single"
        tone="client"
        locale={dateFnsLocale}
        selected={selectedDate}
        onSelect={handleSelect}
        disabled={disabledMatcher}
        defaultMonth={selectedDate || minDate || new Date()}
        initialFocus
      />
    </ResponsiveDateSurface>
  );
}

export function ClientDateRangePicker({
  from,
  to,
  onChange,
  min,
  max,
  disabled,
  label,
  locale = "vi",
  placeholder = "Chọn ngày nhận – trả phòng",
  clearable = false,
  nightsLabel,
  title,
  className = "",
}) {
  const [open, setOpen] = useState(false);
  const fromDate = useMemo(() => parseIsoDate(from), [from]);
  const toDate = useMemo(() => parseIsoDate(to), [to]);
  const minDate = useMemo(
    () => (typeof min === "string" ? parseIsoDate(min) : min),
    [min]
  );
  const maxDate = useMemo(
    () => (typeof max === "string" ? parseIsoDate(max) : max),
    [max]
  );
  const dateFnsLocale = dateFnsLocaleFor(locale);

  const selectedRange = useMemo(
    () => ({
      from: fromDate,
      to: toDate,
    }),
    [fromDate, toDate]
  );

  const disabledMatcher = useMemo(() => {
    const matchers = [];
    if (minDate) matchers.push({ before: minDate });
    if (maxDate) matchers.push({ after: maxDate });
    if (disabled) {
      if (typeof disabled === "function") matchers.push(disabled);
      else if (Array.isArray(disabled)) matchers.push(...disabled);
      else matchers.push(disabled);
    }
    return matchers;
  }, [minDate, maxDate, disabled]);

  function handleSelect(range) {
    if (!range) {
      onChange?.({ from: "", to: "" });
      return;
    }
    const nextFrom = range.from ? toIsoDate(range.from) : "";
    const nextTo = range.to ? toIsoDate(range.to) : "";
    onChange?.({ from: nextFrom, to: nextTo });
    if (range.from && range.to) {
      setOpen(false);
    }
  }

  const rangeDisplay = useMemo(() => {
    if (from && to) {
      const fromFormatted = formatDisplayDate(from, locale);
      const toFormatted = formatDisplayDate(to, locale);
      let text = `${fromFormatted} – ${toFormatted}`;
      if (nightsLabel) {
        text += ` (${nightsLabel})`;
      }
      return text;
    }
    if (from) {
      return `${formatDisplayDate(from, locale)} – ...`;
    }
    return "";
  }, [from, to, locale, nightsLabel]);

  return (
    <ResponsiveDateSurface
      open={open}
      onOpenChange={setOpen}
      title={title || label || "Chọn khoảng ngày"}
      trigger={
        <DateFieldShell
          label={label}
          valueText={rangeDisplay}
          placeholder={placeholder}
          clearable={clearable}
          onClear={() => onChange?.({ from: "", to: "" })}
          open={open}
          onClick={() => setOpen((prev) => !prev)}
          className={className}
        />
      }
    >
      {(isDesktop) => (
        <Calendar
          mode="range"
          tone="client"
          numberOfMonths={isDesktop ? 2 : 1}
          locale={dateFnsLocale}
          selected={selectedRange}
          onSelect={handleSelect}
          disabled={disabledMatcher}
          defaultMonth={fromDate || minDate || new Date()}
          initialFocus
        />
      )}
    </ResponsiveDateSurface>
  );
}
