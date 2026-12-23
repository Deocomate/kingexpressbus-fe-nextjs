"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Maximize2, Minimize2 } from "lucide-react";
import { cn } from "@/utils/cn";

const FLING_MS = 280;
const SWIPE_PX = 60;
const TAP_PX = 8;

// How the photos under the top one peek out, nearest first.
const PEEK = [
  "none",
  "translate(3%, 2%) rotate(4deg)",
  "translate(-3%, 3%) rotate(-5deg)",
];

/**
 * A pile of photos to go through one by one: swipe or drag the top photo away,
 * tap its right / left side, use the buttons, or the arrow keys of the keyboard
 * while in a dialog. Never advances by itself. Bars on top show the position.
 *
 * labels: { photo(n, total), previous, next, expand, collapse }
 */
export function PhotoStack({ images, alt, labels, expanded, onToggleExpanded, className }) {
  const total = images.length;
  const [index, setIndex] = useState(0);
  const [dragX, setDragX] = useState(0);
  const [flying, setFlying] = useState(null);
  const start = useRef(null);
  const timer = useRef(null);
  const root = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  function go(step, throwTo) {
    if (total < 2) return;
    clearTimeout(timer.current);
    setFlying({ photo: index, to: throwTo ?? -step });
    setIndex((index + step + total) % total);
    timer.current = setTimeout(() => setFlying(null), FLING_MS);
  }

  function onPointerDown(event) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    start.current = { x: event.clientX, moved: 0 };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function onPointerMove(event) {
    if (!start.current) return;
    start.current.moved = event.clientX - start.current.x;
    setDragX(start.current.moved);
  }
  function onPointerUp(event) {
    if (!start.current) return;
    const { moved } = start.current;
    start.current = null;
    setDragX(0);
    if (Math.abs(moved) < TAP_PX) {
      const box = event.currentTarget.getBoundingClientRect();
      go(event.clientX - box.left < box.width / 3 ? -1 : 1);
    } else if (Math.abs(moved) > SWIPE_PX) {
      go(moved < 0 ? 1 : -1, Math.sign(moved));
    }
  }
  function onPointerCancel() {
    start.current = null;
    setDragX(0);
  }

  // Arrow keys work anywhere in the surrounding dialog.
  useEffect(() => {
    const scope = root.current?.closest("[role=dialog]");
    if (!scope) return undefined;
    function onKeyDown(event) {
      if (event.key === "ArrowRight") go(1);
      if (event.key === "ArrowLeft") go(-1);
    }
    scope.addEventListener("keydown", onKeyDown);
    return () => scope.removeEventListener("keydown", onKeyDown);
  });

  function photoStyle(photo) {
    const depth = (photo - index + total) % total;
    if (flying?.photo === photo) {
      return {
        zIndex: total + 1,
        opacity: 0,
        transform: `translateX(${flying.to * 115}%) rotate(${flying.to * 16}deg)`,
      };
    }
    if (depth === 0) {
      return {
        zIndex: total,
        transform: dragX ? `translateX(${dragX}px) rotate(${dragX / 28}deg)` : "none",
        transition: dragX ? "none" : undefined,
      };
    }
    return {
      zIndex: total - depth,
      transform: PEEK[Math.min(depth, PEEK.length - 1)],
      opacity: depth < PEEK.length ? 1 : 0,
    };
  }

  const control =
    "inline-flex size-11 items-center justify-center rounded-full bg-white text-ink transition-colors hover:bg-brand-100";

  return (
    <div
      ref={root}
      role="group"
      aria-roledescription="carousel"
      aria-label={alt}
      className={cn("relative flex flex-col overflow-hidden", className)}
    >
      {total > 1 ? (
        <div className="flex gap-1.5 pb-2 pl-4 pr-16 pt-5" aria-hidden="true">
          {images.map((src, photo) => (
            <span
              key={src}
              className={cn(
                "h-1 flex-1 rounded-full transition-colors",
                photo <= index ? "bg-current" : "bg-current opacity-25",
              )}
            />
          ))}
        </div>
      ) : null}

      <div className="grid min-h-0 flex-1 place-items-center [container-type:size]">
        <div
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerCancel}
          className={cn(
            "relative aspect-[4/3] w-[min(84cqw,114cqh)] select-none [touch-action:pan-y]",
            total > 1 && "cursor-grab active:cursor-grabbing",
          )}
        >
          {images.map((src, photo) => (
            <div
              key={src}
              aria-hidden={photo !== index}
              style={photoStyle(photo)}
              className="absolute inset-0 overflow-hidden rounded-xl border-4 border-white bg-panel shadow-lift transition-[transform,opacity] duration-300 ease-out sm:border-[6px]"
            >
              <Image
                src={src}
                alt={`${alt}, ${labels.photo(photo + 1, total)}`}
                fill
                sizes="(min-width: 1024px) 860px, 90vw"
                loading="eager"
                draggable={false}
                className="object-cover"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between px-4 pb-4 pt-2">
        <button
          type="button"
          onClick={onToggleExpanded}
          aria-label={expanded ? labels.collapse : labels.expand}
          title={expanded ? labels.collapse : labels.expand}
          className={control}
        >
          {expanded ? (
            <Minimize2 className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Maximize2 className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
        {total > 1 ? (
          <div className="flex items-center gap-3">
            <span className="font-numeric text-xl font-bold tabular-nums" aria-live="polite">
              <span className="sr-only">{labels.photo(index + 1, total)}</span>
              <span aria-hidden="true">
                {index + 1}/{total}
              </span>
            </span>
            <button type="button" onClick={() => go(-1)} aria-label={labels.previous} className={control}>
              <ChevronLeft className="h-6 w-6" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => go(1)} aria-label={labels.next} className={control}>
              <ChevronRight className="h-6 w-6" aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

/** The small pile that opens the viewer. Decorative: the button around it is labelled. */
export function PhotoPile({ images, sizes, className }) {
  return (
    <span className={cn("relative block aspect-[4/3]", className)} aria-hidden="true">
      {images.slice(0, 3).map((src, depth) => (
        <span
          key={src}
          style={{ zIndex: 3 - depth, transform: PEEK[depth] }}
          className={cn(
            "absolute inset-0 overflow-hidden rounded-md border-2 border-white bg-panel shadow-[0_1px_4px_rgba(23,19,58,0.35)] transition-transform duration-200",
            depth === 1 && "group-hover:[translate:7%_0]",
            depth === 2 && "group-hover:[translate:-7%_0]",
          )}
        >
          <Image src={src} alt="" fill sizes={sizes} className="object-cover" />
        </span>
      ))}
    </span>
  );
}
