import {
  ArrowDownWideNarrow,
  Check,
  Clock,
  RotateCcw,
  Star,
  Wallet,
} from "lucide-react";

/**
 * Route list filter fields (origin/destination/date).
 */
export function RouteFilterFields({
  filterState,
  sortOptions,
  timeRangeOptions,
  serviceOptions,
  priceRange,
  labels,
}) {
  return (
    <div className="grow space-y-0">
      <div className="border-b border-line p-5">
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.1em] text-ink">
          <ArrowDownWideNarrow
            className="h-3.5 w-3.5 text-brand-600"
            aria-hidden="true"
          />
          {labels.sort_title}
        </p>
        <div className="mt-3 space-y-2.5">
          {sortOptions.map((option) => (
            <label key={option.value} className="flex cursor-pointer items-center gap-3 text-sm text-muted hover:text-ink">
              <input
                type="radio"
                name="sort"
                value={option.value}
                defaultChecked={filterState.sort === option.value}
                className="h-4 w-4 accent-brand-600"
              />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
      </div>
      <div className="border-b border-line p-5">
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.1em] text-ink">
          <Wallet className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
          {labels.price_title}
        </p>
        <div className="mt-3 flex items-center gap-3">
          <input
            type="number"
            name="price_min"
            defaultValue={filterState.priceMin}
            placeholder={
              priceRange.min ? String(priceRange.min) : labels.price_from
            }
            min={0}
            inputMode="numeric"
            className="ksb-form-control w-full px-4 py-2.5 text-sm"
          />
          <span className="text-line-strong">-</span>
          <input
            type="number"
            name="price_max"
            defaultValue={filterState.priceMax}
            placeholder={
              priceRange.max ? String(priceRange.max) : labels.price_to
            }
            min={0}
            inputMode="numeric"
            className="ksb-form-control w-full px-4 py-2.5 text-sm"
          />
        </div>
      </div>
      {timeRangeOptions.length > 0 && (
        <div className="border-b border-line p-5">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.1em] text-ink">
            <Clock className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
            {labels.time_range_title}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {timeRangeOptions.map((option) => {
              const checked = filterState.timeRanges.includes(option.key);
              return (
                <label key={option.key} className="cursor-pointer">
                  <input
                    type="checkbox"
                    name="time_ranges"
                    value={option.key}
                    defaultChecked={checked}
                    className="peer sr-only"
                  />
                  <span className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-muted transition hover:border-line-strong hover:text-ink peer-checked:border-ink peer-checked:bg-ink peer-checked:text-white peer-focus-visible:ring-4 peer-focus-visible:ring-brand-500/30">
                    {option.label}
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      )}
      {serviceOptions.length > 0 && (
        <div className="p-5">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.1em] text-ink">
            <Star className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
            {labels.services_title}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {serviceOptions.map((service) => {
              const checked = filterState.services.includes(service);
              return (
                <label key={service} className="cursor-pointer">
                  <input
                    type="checkbox"
                    name="services"
                    value={service}
                    defaultChecked={checked}
                    className="peer sr-only"
                  />
                  <span className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-muted transition hover:border-line-strong hover:text-ink peer-checked:border-ink peer-checked:bg-ink peer-checked:text-white peer-focus-visible:ring-4 peer-focus-visible:ring-brand-500/30">
                    {service}
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      )}
      <div className="border-t border-line p-4">
        <button
          type="submit"
          className="ksb-btn-dark w-full text-sm"
        >
          <Check className="h-4 w-4" aria-hidden="true" />
          {labels.apply_button}
        </button>
      </div>
    </div>
  );
}
export function RouteFilterClearLink({ href, label }) {
  return (
    <a
      href={href}
      className="mt-2 flex w-full items-center justify-center gap-2 min-h-[44px] rounded-control border border-line bg-surface text-sm font-semibold text-muted transition hover:border-line-strong hover:bg-panel hover:text-ink"
    >
      <RotateCcw className="h-4 w-4" aria-hidden="true" />
      {label}
    </a>
  );
}
