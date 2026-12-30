"use client";

import { useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

const CONTROL =
  "inline-flex size-11 items-center justify-center rounded-full bg-white text-ink transition-colors hover:bg-brand-100";

/** Full-screen photos, never cropped: swipe, the buttons or the arrow keys. */
function PhotoViewer({ name, images, startIndex }) {
  const t = useTranslations("client.route_show.details_modal");
  const [index, setIndex] = useState(startIndex);
  const track = useRef(null);
  const total = images.length;

  // Open on the tapped photo, before the first paint.
  useLayoutEffect(() => {
    track.current.scrollLeft = startIndex * track.current.clientWidth;
  }, [startIndex]);

  // `index` follows the scroll position, whether a finger or a button moved it.
  function go(step) {
    const node = track.current;
    const next = (index + step + total) % total;
    node.scrollTo({
      left: next * node.clientWidth,
      // Wrapping round would otherwise race past every photo.
      behavior: Math.abs(next - index) === 1 ? "smooth" : "instant",
    });
  }

  function onKeyDown(event) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    go(event.key === "ArrowRight" ? 1 : -1);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col" onKeyDown={onKeyDown}>
      <div className="py-4 pl-4 pr-16">
        <DialogTitle className="font-display text-2xl font-bold leading-tight text-white">
          {name}
        </DialogTitle>
        <DialogDescription className="sr-only" aria-live="polite">
          {t("photo_position", { current: index + 1, total })}
        </DialogDescription>
      </div>
      <div
        ref={track}
        tabIndex={0}
        role="group"
        aria-label={name}
        onScroll={(event) => {
          const { scrollLeft, clientWidth } = event.currentTarget;
          setIndex(Math.min(total - 1, Math.max(0, Math.round(scrollLeft / clientWidth))));
        }}
        className="flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto overscroll-contain outline-none [scrollbar-width:none]"
      >
        {images.map((src, photo) => (
          <div key={src} className="relative h-full w-full shrink-0 snap-center snap-always">
            <Image
              src={src}
              alt={`${name}, ${t("photo_position", { current: photo + 1, total })}`}
              fill
              sizes="100vw"
              loading={Math.abs(photo - index) <= 1 ? "eager" : "lazy"}
              draggable={false}
              className="object-contain"
            />
          </div>
        ))}
      </div>
      {total > 1 ? (
        <div className="ksb-safe-bottom flex items-center justify-center gap-5 px-4 pt-3 text-white">
          <button type="button" onClick={() => go(-1)} aria-label={t("lightbox_prev_aria")} className={CONTROL}>
            <ChevronLeft className="h-6 w-6" aria-hidden="true" />
          </button>
          <span className="font-numeric text-xl font-bold tabular-nums" aria-hidden="true">
            {index + 1}/{total}
          </span>
          <button type="button" onClick={() => go(1)} aria-label={t("lightbox_next_aria")} className={CONTROL}>
            <ChevronRight className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  );
}

/** Photos of one bus type; tapping one opens it full screen. */
export function BusGallery({ name, images, priority = false }) {
  const t = useTranslations("client.route_show.details_modal");
  const [openAt, setOpenAt] = useState(null);
  const opener = useRef(null);
  const total = images.length;

  return (
    <>
      <ul className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-3">
        {images.map((src, photo) => (
          // On two columns an odd first photo spans both, so no cell stays empty.
          <li key={src} className={total % 2 && photo === 0 ? "max-lg:col-span-2" : undefined}>
            <button
              type="button"
              onClick={(event) => {
                opener.current = event.currentTarget;
                setOpenAt(photo);
              }}
              aria-label={`${name}, ${t("photo_position", { current: photo + 1, total })}`}
              className="group relative block aspect-[4/3] w-full cursor-zoom-in overflow-hidden bg-panel"
            >
              <Image
                src={src}
                alt=""
                fill
                priority={priority && photo === 0}
                sizes={
                  total % 2 && photo === 0
                    ? "(min-width: 1024px) 33vw, 100vw"
                    : "(min-width: 1024px) 33vw, 50vw"
                }
                className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </button>
          </li>
        ))}
      </ul>
      <Dialog open={openAt !== null} onOpenChange={(open) => !open && setOpenAt(null)}>
        <DialogContent
          overlayClassName="bg-contrast-900 backdrop-blur-none"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            opener.current?.focus();
          }}
          className="h-dvh max-h-none w-full max-w-none rounded-none border-0 bg-contrast-900 text-white shadow-none ring-0 [&>button]:right-2 [&>button]:top-2 [&>button]:z-10 [&>button]:inline-flex [&>button]:size-11 [&>button]:items-center [&>button]:justify-center [&>button]:rounded-full [&>button]:bg-white [&>button]:text-ink [&>button]:opacity-100 [&>button]:hover:bg-brand-100 [&>button_svg]:size-5"
        >
          {openAt !== null ? (
            <PhotoViewer name={name} images={images} startIndex={openAt} />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
