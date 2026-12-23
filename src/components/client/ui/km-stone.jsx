import { cn } from "@/utils/cn";

/**
 * Roadside km stone: the red-capped marker on every Vietnamese highway. Used
 * wherever a distance is shown. Renders nothing visible without a distance
 * but keeps the column aligned.
 */
export function KmStone({ km, size = "sm", className }) {
  if (!km) {
    return <span className={cn("inline-block w-14 shrink-0", className)} aria-hidden="true" />;
  }
  return (
    <span className={cn("ksb-km", size === "lg" && "ksb-km--lg", className)}>
      <b>{km}</b>
      <small>km</small>
    </span>
  );
}
