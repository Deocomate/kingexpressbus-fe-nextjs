"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { useBodyScrollLock } from "@/hooks/use-body-scroll-lock";

export function BookingDetailSheet({
  open,
  onClose,
  title = "Chi tiết đặt chỗ",
  closeLabel = "Đóng",
  children,
}) {
  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e) {
      if (e.key === "Escape") {
        onClose?.();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <>
      <button
        type="button"
        className="fixed inset-0 z-drawer bg-black/40 xl:hidden"
        aria-label={closeLabel}
        onClick={onClose}
      />
      <div
        className="fixed bottom-0 left-0 right-0 z-modal xl:hidden"
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="max-h-[80dvh] overflow-y-auto rounded-t-2xl bg-surface p-5 shadow-card ksb-safe-bottom">
          <div className="mx-auto mb-3 h-1.5 w-12 rounded-sm bg-line-strong" />
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display font-bold text-ink">{title}</h3>
            <button
              type="button"
              className="flex size-11 items-center justify-center rounded-sm bg-panel text-muted hover:text-ink"
              aria-label={closeLabel}
              onClick={onClose}
            >
              <X className="size-5" />
            </button>
          </div>
          {children}
        </div>
      </div>
    </>
  );
}
