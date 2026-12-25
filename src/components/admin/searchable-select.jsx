"use client";

/** Select with a search box, for a list that is already loaded. */
import { useId, useRef, useState } from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/utils/cn";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

/** "Sapa - Hà Nội" → "sapa ha noi" */
function searchable(text) {
  return String(text ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const squeeze = (text) => text.replaceAll(" ", "");

/** Every typed word must match; names starting with the typed text come first. */
function filterOptions(options, query) {
  const wanted = searchable(query);
  if (!wanted) return options;
  const words = wanted.split(" ");
  const first = [];
  const rest = [];
  for (const option of options) {
    const text = squeeze(searchable(option.label));
    if (!words.every((w) => text.includes(w))) continue;
    (text.startsWith(squeeze(wanted)) ? first : rest).push(option);
  }
  return [...first, ...rest];
}

/** @param {{options: {value: string, label: string}[]}} props */
export function SearchableSelect({
  label,
  value,
  onChange,
  options,
  placeholder = "Chọn…",
}) {
  const listId = useId();
  const listRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const selected = options.find((o) => o.value === value);
  const shown = filterOptions(options, query);

  function toggle(next) {
    setOpen(next);
    setQuery("");
    setActive(0);
  }

  function pick(option) {
    onChange(option.value);
    toggle(false);
  }

  function move(step) {
    const next = Math.max(Math.min(active + step, shown.length - 1), 0);
    setActive(next);
    listRef.current?.children[next]?.scrollIntoView({ block: "nearest" });
  }

  function onKeyDown(e) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      move(e.key === "ArrowDown" ? 1 : -1);
    } else if (e.key === "Enter" && !e.nativeEvent.isComposing) {
      e.preventDefault(); // never submits the form around it
      if (shown[active]) pick(shown[active]);
    }
  }

  return (
    // modal: otherwise a surrounding dialog blocks wheel scrolling in the list
    <Popover modal open={open} onOpenChange={toggle}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={!options.length}
          aria-label={selected ? `${label}: ${selected.label}` : label}
          className="flex h-10 w-full items-center justify-between gap-2 rounded-admin-md border border-admin-border-strong bg-admin-surface px-3 text-left text-sm text-admin-ink shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-admin-ring disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span className={cn("truncate", !selected && "text-admin-muted-fg")}>
            {selected?.label ?? placeholder}
          </span>
          <ChevronsUpDown className="size-4 shrink-0 text-admin-muted-fg" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="pointer-events-auto w-[var(--radix-popover-trigger-width)] p-2">
        <Input
          role="combobox"
          aria-label={`Tìm ${label.toLowerCase()}`}
          aria-expanded
          aria-controls={listId}
          aria-activedescendant={
            shown[active] ? `${listId}-${active}` : undefined
          }
          autoComplete="off"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            listRef.current?.scrollTo({ top: 0 });
          }}
          onKeyDown={onKeyDown}
          placeholder="Gõ để tìm, không cần dấu…"
        />
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label={label}
          className="mt-2 max-h-56 overflow-y-auto"
        >
          {shown.map((o, i) => (
            <li
              key={o.value}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={o.value === value}
              onMouseMove={() => setActive(i)}
              onClick={() => pick(o)}
              className={cn(
                "flex cursor-pointer items-center gap-2 rounded-admin-sm px-2 py-1.5 text-sm",
                i === active && "bg-admin-surface-hover",
              )}
            >
              <Check
                className={cn(
                  "size-3.5 shrink-0",
                  o.value !== value && "opacity-0",
                )}
              />
              {o.label}
            </li>
          ))}
        </ul>
        {!shown.length ? (
          <p className="px-2 py-1.5 text-sm text-admin-muted">
            Không có kết quả
          </p>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}
