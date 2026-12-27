"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Loader2, LocateFixed } from "lucide-react";

// Above this the position comes from the network and can be kilometres off.
const ROUGH_ACCURACY_M = 1000;

/**
 * Asks the browser where the guest is, only when they tap. The position stays
 * on the page: it is never sent to our server or to Google.
 */
export function LocateButton({ origin, onLocate }) {
  const t = useTranslations("client.booking.distance");
  const [status, setStatus] = useState("idle");

  function locate() {
    if (!navigator.geolocation) {
      setStatus("failed");
      return;
    }
    setStatus("loading");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setStatus("idle");
        onLocate({
          latitude: coords.latitude,
          longitude: coords.longitude,
          rough: coords.accuracy > ROUGH_ACCURACY_M,
        });
      },
      (error) => setStatus(error.code === error.PERMISSION_DENIED ? "denied" : "failed"),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  }

  const loading = status === "loading";
  const Icon = loading ? Loader2 : LocateFixed;
  let note = null;
  if (status === "denied" || status === "failed") note = t(status);
  else if (origin) note = t(origin.rough ? "note_rough" : "note");

  return (
    <div className="mb-2">
      <button
        type="button"
        onClick={locate}
        disabled={loading}
        className="inline-flex min-h-[40px] items-center gap-2 font-semibold text-brand-700 underline-offset-4 hover:underline disabled:opacity-60"
      >
        <Icon className={loading ? "h-4 w-4 animate-spin" : "h-4 w-4"} aria-hidden="true" />
        {t(origin ? "refresh" : "button")}
      </button>
      <p aria-live="polite" className="text-sm text-muted">
        {note}
      </p>
    </div>
  );
}
