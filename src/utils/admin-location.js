// The admin only works on devices that share their location.

export const LOCATION_DENIED = "denied";
export const LOCATION_UNAVAILABLE = "unavailable";

/** The Android app checks the location itself (see web-admin.js there). */
export function isInAndroidApp() {
  return "KexApp" in window;
}

/**
 * Current position as the API expects it. Shows the browser's question when
 * needed. Rejects with LOCATION_DENIED or LOCATION_UNAVAILABLE.
 */
export function readLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(LOCATION_UNAVAILABLE);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        resolve({
          latitude: coords.latitude,
          longitude: coords.longitude,
          accuracy: coords.accuracy,
        }),
      (error) =>
        reject(
          error.code === error.PERMISSION_DENIED
            ? LOCATION_DENIED
            : LOCATION_UNAVAILABLE,
        ),
      { timeout: 20_000, maximumAge: 300_000 },
    );
  });
}

/** Live PermissionStatus of the location, or null where browsers lack it. */
export async function locationPermission() {
  try {
    return await navigator.permissions.query({ name: "geolocation" });
  } catch {
    return null;
  }
}
