"use client";
import { useEffect, useRef, useState } from "react";
import { Info } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/utils/cn";

const CLOSE_DELAY_MS = 160;

/**
 * Extra detail kept off the page until asked for. Opens on mouse hover, on
 * tap and on keyboard (Tab to it, Enter / Space; Esc closes), so nothing here
 * is mouse-only. Never put prices, deadlines or conditions in it.
 *
 * `label` names the button for screen readers; `children` is the detail.
 * Pass `text` to use words instead of the round "i".
 */
export function InfoTip({ label, text, children, side = "top", className }) {
  const [open, setOpen] = useState(false);
  // A tap or click pins the tip, so moving the mouse away keeps it readable.
  const pinned = useRef(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  function onEnter(event) {
    if (event.pointerType !== "mouse") return;
    clearTimeout(timer.current);
    setOpen(true);
  }
  function onLeave(event) {
    if (event.pointerType !== "mouse" || pinned.current) return;
    timer.current = setTimeout(() => setOpen(false), CLOSE_DELAY_MS);
  }
  function onOpenChange(next) {
    // Clicking a tip that hover already opened pins it instead of closing it.
    if (!next && !pinned.current && open) {
      pinned.current = true;
      return;
    }
    pinned.current = next;
    setOpen(next);
  }
  function dismiss() {
    pinned.current = false;
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={text ? undefined : label}
          onPointerEnter={onEnter}
          onPointerLeave={onLeave}
          className={cn(
            "relative cursor-help align-middle text-brand-700 before:absolute before:-inset-3 before:content-['']",
            text
              ? "text-left font-medium underline decoration-dotted decoration-2 underline-offset-4"
              : "inline-flex h-5 w-5 items-center justify-center",
            className,
          )}
        >
          {text ?? <Info className="h-[18px] w-[18px]" aria-hidden="true" />}
        </button>
      </PopoverTrigger>
      <PopoverContent
        side={side}
        align="center"
        sideOffset={8}
        collisionPadding={12}
        onOpenAutoFocus={(event) => event.preventDefault()}
        onEscapeKeyDown={dismiss}
        onInteractOutside={dismiss}
        onPointerEnter={onEnter}
        onPointerLeave={onLeave}
        className="max-w-[min(20rem,calc(100vw-1.5rem))] rounded-panel border-0 bg-contrast-900 px-4 py-3 text-base leading-snug text-white shadow-lift"
      >
        {children}
      </PopoverContent>
    </Popover>
  );
}
