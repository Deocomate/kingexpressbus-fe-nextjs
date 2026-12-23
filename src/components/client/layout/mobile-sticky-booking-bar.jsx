"use client";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";

/**
 * Mobile sticky booking bar on the route detail page.
 * Hidden while `#availabilities` is on screen.
 */
export function MobileStickyBookingBar({ lowestPrice, locale }) {
  const t = useTranslations("client.route_show");
  const [visible, setVisible] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const target = document.getElementById("availabilities");
    if (!target || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setVisible(!entry.isIntersecting);
      },
      {
        threshold: 0.3,
      },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      className={`z-action-bar ksb-mobile-action-bar fixed bottom-0 left-0 right-0 transform border-t-2 border-ink bg-surface transition-transform duration-300 lg:hidden ${visible ? "translate-y-0" : "translate-y-full"}`}
    >
      <div className="ksb-container py-3">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm text-muted">{t("mobile_bar.from")}</p>
            <p className="ksb-price text-3xl leading-none">
              {lowestPrice.toLocaleString(locale === "vi" ? "vi-VN" : "en-US")}đ
            </p>
          </div>
          <a
            href="#availabilities"
            className="ksb-btn-primary max-w-48 flex-1 px-6"
          >
            {t("mobile_bar.view_trips")}
          </a>
        </div>
      </div>
    </div>
  );
}
