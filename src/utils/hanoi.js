/**
 * True for the Hà Nội province name in any spelling ("Hà Nội", "Hanoi").
 * Buses arriving in Hà Nội use a fixed drop-off and never drop at hotels.
 */
export function isHanoi(provinceName) {
  return (
    String(provinceName ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f\s]/g, "")
      .toLowerCase() === "hanoi"
  );
}
