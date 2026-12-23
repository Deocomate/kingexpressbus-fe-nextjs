import Image from "next/image";

/** Photos in one row that scrolls sideways; nothing for a single photo. */
export function Filmstrip({ images }) {
  if (images.length < 2) return null;
  return (
    <div className="flex snap-x gap-2 overflow-x-auto pt-2" tabIndex={0} role="group">
      {images.map((src) => (
        <div
          key={src}
          className="relative h-48 w-72 shrink-0 snap-start bg-panel md:h-64 md:w-96"
        >
          <Image
            src={src}
            alt=""
            fill
            sizes="(min-width: 768px) 24rem, 18rem"
            className="object-cover"
          />
        </div>
      ))}
    </div>
  );
}
