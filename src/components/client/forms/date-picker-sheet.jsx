"use client";
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useBodyScrollLock } from "@/hooks/use-body-scroll-lock";

export function ResponsiveDateSurface({
  open,
  onOpenChange,
  trigger,
  children,
  title = "Chọn ngày",
  closeLabel = "Đóng",
}) {
  const [isDesktop, setIsDesktop] = useState(true);
  const [mounted, setMounted] = useState(false);
  const closeBtnRef = useRef(null);

  useEffect(() => {
    setMounted(true);
    const media = window.matchMedia("(min-width: 768px)");
    setIsDesktop(media.matches);

    function handleChange(e) {
      setIsDesktop(e.matches);
    }
    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  }, []);

  const isMobileOpen = !isDesktop && open;
  useBodyScrollLock(isMobileOpen);

  useEffect(() => {
    if (!isMobileOpen) return;
    closeBtnRef.current?.focus();
    function handleKeyDown(e) {
      if (e.key === "Escape") {
        onOpenChange(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMobileOpen, onOpenChange]);

  const content =
    typeof children === "function" ? children(isDesktop) : children;

  const useSheet = mounted && !isDesktop;

  // The trigger always lives under the same Popover/PopoverTrigger so React
  // keeps one DOM node when the viewport check flips after mount; on mobile
  // the popover stays closed and the bottom sheet renders instead.
  return (
    <Popover
      open={useSheet ? false : open}
      onOpenChange={useSheet ? undefined : onOpenChange}
    >
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      {useSheet ? null : (
        <PopoverContent
          align="start"
          sideOffset={8}
          className="z-popover w-auto rounded-panel border border-line bg-surface p-2 shadow-lift"
        >
          {content}
        </PopoverContent>
      )}
      {useSheet && open && (
        <div className="md:hidden">
          <div
            className="fixed inset-0 z-drawer bg-black/50 backdrop-blur-xs animate-in fade-in-0 duration-200"
            onClick={() => onOpenChange(false)}
            aria-hidden="true"
          />
          <div
            className="fixed bottom-0 left-0 right-0 z-modal flex max-h-[90dvh] flex-col rounded-t-2xl border-t border-line bg-surface p-4 shadow-card ksb-safe-bottom animate-in slide-in-from-bottom duration-200"
            role="dialog"
            aria-modal="true"
            aria-label={title}
          >
            <div className="mx-auto mb-2.5 h-1.5 w-12 rounded-full bg-line-strong/60" />
            <div className="mb-2 flex items-center justify-between border-b border-line pb-2.5">
              <h3 className="text-base font-bold text-ink">{title}</h3>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={() => onOpenChange(false)}
                aria-label={closeLabel}
                className="inline-flex size-9 items-center justify-center rounded-md border border-line bg-page text-muted hover:text-ink hover:bg-panel transition active:scale-95"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="flex flex-1 items-center justify-center overflow-y-auto py-2">
              <div className="w-full max-w-[340px] flex justify-center">
                {content}
              </div>
            </div>
          </div>
        </div>
      )}
    </Popover>
  );
}
