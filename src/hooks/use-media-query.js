import { useSyncExternalStore } from "react";

/** False on the server and during hydration. */
export function useMediaQuery(query) {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** Below Tailwind's `md`, where the admin shows cards and full-screen dialogs. */
export function useIsPhone() {
  return useMediaQuery("(max-width: 767px)");
}
