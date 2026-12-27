import { useTranslations } from "next-intl";
import { distanceKm, formatDistance, hasPoint, stopKey } from "@/utils/stop-map";
import { cn } from "@/utils/cn";

/** Address without the name it may start with; null when it adds nothing. */
function addressLine(stop) {
  const name = stop.name?.trim() ?? "";
  const address = stop.address?.trim() ?? "";
  if (stopKey(address) === stopKey(name)) return null;
  return address.startsWith(`${name}, `) ? address.slice(name.length + 2) : address;
}

/**
 * Pickup / drop-off radios as points on one line, in the order the bus passes
 * them. The address is only shown when it says more than the name. With the
 * guest's position (`origin`) each stop that has coordinates shows how far it is.
 */
export function BookingStopSection({
  stops,
  selectedId,
  onSelect,
  searchQuery = "",
  dataType,
  origin = null,
  locale,
}) {
  const t = useTranslations("client.booking.distance");
  const q = searchQuery.trim().toLowerCase();
  const visible = stops.filter(
    (stop) =>
      !q || `${stop.name} ${stop.address ?? ""}`.toLowerCase().includes(q),
  );
  const km = new Map(
    origin
      ? stops.filter(hasPoint).map((stop) => [stop.stop_id, distanceKm(origin, stop)])
      : [],
  );
  // "Nearest" is only true when every stop was measured with a good position.
  const nearest =
    origin && !origin.rough && stops.length > 1 && km.size === stops.length
      ? Math.min(...km.values())
      : null;
  return (
    <div className="ksb-stop-line">
      {visible.map((stop) => {
        const idStr = String(stop.stop_id);
        const selected = selectedId === idStr;
        const address = addressLine(stop);
        const away = km.get(stop.stop_id);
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
              {address ? (
                <span className="block text-sm text-muted">{address}</span>
              ) : null}
              {away != null ? (
                <span className="block text-sm font-semibold text-brand-700">
                  {t("away", { distance: formatDistance(away, locale) })}
                  {away === nearest ? ` · ${t("nearest")}` : null}
                </span>
              ) : null}
            </span>
          </label>
        );
      })}
    </div>
  );
}
