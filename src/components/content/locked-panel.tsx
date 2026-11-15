import { Image as ImageIcon, Lock, PlayCircle } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { formatPrice } from "@/lib/format";
import type { PostCard } from "@/lib/queries";

export function LockedPanel({ post, compact }: { post: PostCard; compact?: boolean }) {
  const accent = post.creator.accentColor;
  const cta =
    post.access === "members"
      ? { href: `/${post.creator.slug}#clenstvi`, label: "Připoj se zdarma" }
      : post.minTier
        ? {
            href: `/checkout/${post.minTier.id}`,
            label: `Odemknout za ${formatPrice(post.minTier.price)}/měs.`,
          }
        : { href: `/${post.creator.slug}#clenstvi`, label: "Zobrazit členství" };

  return (
    <div
      className="relative overflow-hidden rounded-xl"
      style={{
        background: `radial-gradient(90% 120% at 10% 0%, color-mix(in oklch, ${accent} 55%, transparent), transparent 70%), radial-gradient(80% 100% at 100% 100%, color-mix(in oklch, ${accent} 40%, #ff7a45 20%), transparent 70%), color-mix(in oklch, ${accent} 18%, var(--card))`,
      }}
    >
      <div className="bg-grid absolute inset-0 opacity-40" />
      <div className={`relative flex flex-col items-center px-6 text-center ${compact ? "py-8" : "py-12"}`}>
        <div className="grid size-12 place-items-center rounded-2xl bg-card/80 shadow-[var(--shadow-soft)] backdrop-blur">
          <Lock className="size-5" />
        </div>
        <p className="mt-3 font-semibold">
          {post.access === "members" ? "Tento příspěvek je pro členy" : "Exkluzivní obsah pro podporovatele"}
        </p>
        <p className="mt-1 flex items-center gap-3 text-xs text-muted-fg">
          {post.imageCount > 0 && (
            <span className="inline-flex items-center gap-1">
              <ImageIcon className="size-3.5" /> {post.imageCount}{" "}
              {post.imageCount === 1 ? "obrázek" : post.imageCount < 5 ? "obrázky" : "obrázků"}
            </span>
          )}
          {post.type === "video" && (
            <span className="inline-flex items-center gap-1">
              <PlayCircle className="size-3.5" /> Video
            </span>
          )}
        </p>
        <ButtonLink href={cta.href} size="sm" variant="ink" className="mt-4">
          {cta.label}
        </ButtonLink>
      </div>
    </div>
  );
}
