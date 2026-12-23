"use client";
import { useEffect, useRef, useState } from "react";
import { MapPin, Search } from "lucide-react";
import { cn } from "@/utils/cn";

export function normalizeLocationText(value) {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

const LOCATION_TYPES = ["province", "district", "stop"];
const MAX_RESULTS = 24;

/**
 * Searchable location picker used for origin and destination in the search
 * bar. The parent owns which field is open so only one menu shows at a time.
 *
 * locations: [{ id, type, name, normalized }]
 * labels: { field, placeholder, noResults, typeLabel(type) }
 */
export function LocationField({
  kind = "origin",
  locations,
  value,
  onSelect,
  open,
  onToggle,
  labels,
  className,
}) {
  const [query, setQuery] = useState("");
  const searchRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    const frame = requestAnimationFrame(() => searchRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [open]);

  const needle = normalizeLocationText(query);
  const filtered = (
    needle
      ? locations.filter((item) => item.normalized.includes(needle))
      : locations
  ).slice(0, MAX_RESULTS);
  const groups = LOCATION_TYPES.map((type) => ({
    type,
    items: filtered.filter((item) => item.type === type),
  })).filter((group) => group.items.length > 0);

  function isSelected(item) {
    return !!value && value.id === item.id && value.type === item.type;
  }

  return (
    <div className={cn("relative min-w-0", open && "ksb-search-bar__field--open", className)}>
      <button
        type="button"
        onClick={onToggle}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={cn("ksb-search-field", open && "ksb-search-field--active")}
      >
        <span
          className={cn(
            "h-4 w-4 shrink-0 rounded-full border-[3px]",
            kind === "destination" ? "border-dropoff bg-dropoff" : "border-ink",
          )}
          aria-hidden="true"
        />
        <span className="min-w-0 flex-1">
          <span className="block text-sm text-muted">
            {labels.field}
          </span>
          <span className="block truncate font-display text-xl font-bold leading-tight text-ink">
            <span key={value?.id} className="ksb-pop">
              {value?.name || labels.placeholder}
            </span>
          </span>
        </span>
        <svg
          viewBox="0 0 12 12"
          className={cn(
            "h-3 w-3 shrink-0 text-muted transition-transform",
            open && "rotate-180 text-brand-700",
          )}
          aria-hidden="true"
          fill="none"
        >
          <path
            d="M2.5 4.5 6 8l3.5-3.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      {open ? (
        <div className="ksb-search-bar__menu">
          <div className="ksb-menu-panel overflow-hidden p-0">
            <div className="border-b border-line p-3">
              <label className="relative block">
                <span className="sr-only">{labels.field}</span>
                <Search
                  className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
                <input
                  ref={searchRef}
                  type="text"
                  autoComplete="off"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={labels.field}
                  className="ksb-form-control h-11 min-h-11 w-full pl-9 pr-3"
                />
              </label>
            </div>
            <div className="max-h-72 overflow-y-auto p-2" role="listbox">
              {groups.map((group) => (
                <div key={group.type} className="mb-2 last:mb-0">
                  <p className="px-2.5 py-1.5 text-sm text-muted">
                    {labels.typeLabel(group.type)}
                  </p>
                  {group.items.map((item) => (
                    <button
                      key={`${item.type}-${item.id}`}
                      type="button"
                      role="option"
                      aria-selected={isSelected(item)}
                      onClick={() => onSelect(item)}
                      className={cn(
                        "flex min-h-[44px] w-full items-center gap-2.5 px-3 py-2 text-left transition-colors",
                        isSelected(item)
                          ? "bg-brand-100 text-ink"
                          : "text-ink hover:bg-panel",
                      )}
                    >
                      <MapPin
                        className={cn(
                          "h-4 w-4 shrink-0",
                          isSelected(item) ? "text-brand-600" : "text-muted/60",
                        )}
                        aria-hidden="true"
                      />
                      <span className="truncate font-medium">
                        {item.name}
                      </span>
                    </button>
                  ))}
                </div>
              ))}
              {groups.length === 0 ? (
                <p className="px-3 py-6 text-center text-sm text-muted">
                  {labels.noResults}
                </p>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
