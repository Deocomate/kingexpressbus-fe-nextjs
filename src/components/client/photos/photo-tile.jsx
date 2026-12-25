import Link from "next/link";
import { Photo } from "@/components/client/photos/photo";
import { cn } from "@/utils/cn";
import { photoSrc } from "@/utils/place-covers";

/** Scenery photo that opens a route; the label sits on a solid corner block. */
export function PhotoTile({ photo, href, label, detail, sizes, className }) {
  return (
    <Link href={href} className={cn("group relative block overflow-hidden bg-contrast-900", className)}>
      <Photo src={photoSrc(photo)} alt="" sizes={sizes} className="object-cover" />
      <span className="absolute bottom-0 left-0 max-w-full bg-contrast-900 px-3 py-2 text-white">
        <span className="block font-display text-lg font-bold leading-tight decoration-brand-500 decoration-[3px] underline-offset-4 group-hover:underline sm:text-xl">
          {label}
        </span>
        {detail ? <span className="hidden text-sm sm:block">{detail}</span> : null}
      </span>
    </Link>
  );
}
