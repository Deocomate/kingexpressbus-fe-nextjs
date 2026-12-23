/** Checkbox / radio list under one heading. */
function FilterGroup({ title, name, type, options, isChecked }) {
  return (
    <fieldset className="border-b border-line py-5">
      <legend className="float-left mb-2 w-full font-semibold">{title}</legend>
      <div className="clear-both">
        {options.map((option) => (
          <label
            key={option.value}
            className="flex min-h-[44px] cursor-pointer items-center gap-3 hover:bg-brand-50"
          >
            <input
              type={type}
              name={name}
              value={option.value}
              defaultChecked={isChecked(option.value)}
              className="h-5 w-5 shrink-0 accent-brand-700"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Sort, price, departure time and amenities for the trips of one route. */
export function RouteFilterFields({
  filterState,
  sortOptions,
  timeRangeOptions,
  serviceOptions,
  priceRange,
  labels,
}) {
  const priceFields = [
    { name: "price_min", value: filterState.priceMin, hint: priceRange.min, label: labels.price_from },
    { name: "price_max", value: filterState.priceMax, hint: priceRange.max, label: labels.price_to },
  ];
  return (
    <div className="px-4">
      <FilterGroup
        title={labels.sort_title}
        name="sort"
        type="radio"
        options={sortOptions}
        isChecked={(value) => filterState.sort === value}
      />
      <fieldset className="border-b border-line py-5">
        <legend className="float-left mb-2 w-full font-semibold">{labels.price_title}</legend>
        <div className="clear-both grid grid-cols-2 gap-3">
          {priceFields.map((field) => (
            <input
              key={field.name}
              type="number"
              name={field.name}
              defaultValue={field.value}
              placeholder={field.hint ? String(field.hint) : field.label}
              aria-label={field.label}
              min={0}
              inputMode="numeric"
              className="ksb-form-control w-full px-3"
            />
          ))}
        </div>
      </fieldset>
      {timeRangeOptions.length > 0 && (
        <FilterGroup
          title={labels.time_range_title}
          name="time_ranges"
          type="checkbox"
          options={timeRangeOptions.map((o) => ({ value: o.key, label: o.label }))}
          isChecked={(value) => filterState.timeRanges.includes(value)}
        />
      )}
      {serviceOptions.length > 0 && (
        <FilterGroup
          title={labels.services_title}
          name="services"
          type="checkbox"
          options={serviceOptions.map((s) => ({ value: s, label: s }))}
          isChecked={(value) => filterState.services.includes(value)}
        />
      )}
      <div className="sticky bottom-0 bg-surface py-4 ksb-safe-bottom">
        <button type="submit" className="ksb-btn-primary w-full">
          {labels.apply_button}
        </button>
      </div>
    </div>
  );
}
