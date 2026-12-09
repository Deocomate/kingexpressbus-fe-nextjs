"use client";

/**
 * Popover that opens on hover/focus (with a short close delay so the pointer
 * can travel into the card) and also on click for touch devices.
 */
import { useRef, useState } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

export function HoverPopover({
  trigger,
  children,
  className,
  align = "start",
  closeDelay = 150,
}) {
  const [open, setOpen] = useState(false);
  const timer = useRef(null);

  function show() {
    clearTimeout(timer.current);
    setOpen(true);
  }

  function hide() {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(false), closeDelay);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <span
          className="inline-flex cursor-pointer"
          onMouseEnter={show}
          onMouseLeave={hide}
          onFocus={show}
          onBlur={hide}
        >
          {trigger}
        </span>
      </PopoverTrigger>
      <PopoverContent
        align={align}
        className={className}
        onMouseEnter={show}
        onMouseLeave={hide}
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        {children}
      </PopoverContent>
    </Popover>
  );
}
