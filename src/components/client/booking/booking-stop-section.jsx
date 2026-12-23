import { cn } from "@/utils/cn";

/**
 * Pickup / drop-off radios as points on one line, in the order the bus passes
 * them. The address is only shown when it says more than the name.
 */
export function BookingStopSection({
  stops,
  selectedId,
  onSelect,
  searchQuery = "",
  dataType,
}) {
  const q = searchQuery.trim().toLowerCase();
  const visible = stops.filter(
    (stop) =>
      !q || `${stop.name} ${stop.address ?? ""}`.toLowerCase().includes(q),
  );
  return (
    <div className="ksb-stop-line">
      {visible.map((stop) => {
        const idStr = String(stop.stop_id);
        const selected = selectedId === idStr;
        const address = stop.address?.trim();
        return (
          <label
            key={idStr}
            className={cn(
              "ksb-choice",
              dataType === "dropoff" && "ksb-choice--dropoff",
              selected && "ksb-choice--selected",
            )}
          >
            <input
              type="radio"
              name={`${dataType}_stop_id`}
              value={idStr}
              checked={selected}
              onChange={() => onSelect(idStr)}
              // Tapping the chosen stop again brings the map back to it.
              onClick={() => onSelect(idStr)}
              className="sr-only"
            />
            <span className="ksb-radio" aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{stop.name}</span>
              {address && address !== stop.name?.trim() ? (
                <span className="block text-sm text-muted">{address}</span>
              ) : null}
            </span>
          </label>
        );
      })}
    </div>
  );
}
