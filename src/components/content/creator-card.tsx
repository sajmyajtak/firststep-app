import { Users } from "lucide-react";
import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { categoryLabel } from "@/lib/constants";
import { formatCompact, formatPrice, plural } from "@/lib/format";
import type { CreatorCard as CreatorCardData } from "@/lib/queries";
import { Cover } from "./cover";

export function CreatorCard({ creator }: { creator: CreatorCardData }) {
  return (
    <Link
      href={`/${creator.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-soft)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-lift)]"
    >
      <Cover src={creator.coverUrl} accent={creator.accentColor} className="h-28">
        <div className="absolute inset-0 bg-gradient-to-t from-black/25 to-transparent transition-opacity group-hover:opacity-60" />
      </Cover>
      <div className="relative flex flex-1 flex-col px-5 pb-5">
        <Avatar src={creator.avatarUrl} name={creator.name} size="lg" ring className="-mt-7" />
        <h3 className="mt-3 truncate font-semibold tracking-tight">{creator.name}</h3>
        <p className="mt-1 line-clamp-2 text-sm text-muted-fg">{creator.headline}</p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-4 text-xs text-muted-fg">
          <span className="inline-flex items-center gap-1">
            <Users className="size-3.5" />
            {formatCompact(creator.memberCount)} {plural(creator.memberCount, ["člen", "členové", "členů"])}
          </span>
          <span className="truncate">{categoryLabel(creator.category)}</span>
        </div>
        {creator.minPrice != null && (
          <div className="mt-3 rounded-xl bg-muted px-3 py-2 text-xs">
            Členství od <span className="font-semibold text-fg">{formatPrice(creator.minPrice)}</span> / měsíc
          </div>
        )}
      </div>
    </Link>
  );
}
