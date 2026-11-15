import { cn, toEmbedUrl } from "@/lib/utils";

export function ImageGallery({ images, className }: { images: string[]; className?: string }) {
  if (images.length === 0) return null;
  const shown = images.slice(0, 4);
  const extra = images.length - shown.length;
  return (
    <div
      className={cn(
        "grid gap-1 overflow-hidden rounded-xl",
        shown.length === 1 ? "grid-cols-1" : "grid-cols-2",
        className,
      )}
    >
      {shown.map((src, i) => (
        <div
          key={src + i}
          className={cn(
            "relative overflow-hidden bg-muted",
            shown.length === 1 ? "aspect-video" : "aspect-square",
            shown.length === 3 && i === 0 && "row-span-2 aspect-auto",
          )}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
          {extra > 0 && i === shown.length - 1 && (
            <div className="absolute inset-0 grid place-items-center bg-black/50 text-2xl font-semibold text-white">
              +{extra}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export function FullGallery({ images }: { images: string[] }) {
  if (images.length === 0) return null;
  return (
    <div className="flex flex-col gap-3">
      {images.map((src, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={src + i} src={src} alt="" className="w-full rounded-xl bg-muted object-cover" />
      ))}
    </div>
  );
}

export function VideoEmbed({ url, className }: { url: string; className?: string }) {
  const embed = toEmbedUrl(url);
  if (!embed) {
    return (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer nofollow"
        className={cn("block rounded-xl bg-muted p-4 text-sm text-brand hover:underline", className)}
      >
        ▶ Přehrát video
      </a>
    );
  }
  return (
    <div className={cn("relative aspect-video overflow-hidden rounded-xl bg-black", className)}>
      <iframe
        src={embed}
        title="Video"
        loading="lazy"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        className="absolute inset-0 size-full"
      />
    </div>
  );
}
