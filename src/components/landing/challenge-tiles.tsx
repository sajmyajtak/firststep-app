"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { cn } from "@/lib/utils";

type Tile = { id: string; label: string; emoji: string; count: number; best: { title: string; reward: string; slug: string } | null; message: string };

/** Pick a category and see how the app would react. */
export function ChallengeTiles({ tiles }: { tiles: Tile[] }) {
  const [active, setActive] = useState(tiles[0]?.id);
  const t = tiles.find((x) => x.id === active) ?? tiles[0];
  return (
    <div className="rounded-[2rem] border border-white/15 bg-white/8 p-5 backdrop-blur sm:p-7">
      <p className="text-sm text-on-night-2">Vyber si, kde chceš ušetřit nebo vydělat:</p>
      <div className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-4">
        {tiles.map((x) => (
          <button
            key={x.id}
            type="button"
            onClick={() => setActive(x.id)}
            aria-pressed={active === x.id}
            className={cn(
              "flex flex-col items-center gap-1.5 rounded-2xl border px-2 py-3.5 text-xs font-semibold transition-colors",
              active === x.id ? "border-action bg-action text-action-fg" : "border-white/15 text-on-night hover:bg-white/10",
            )}
          >
            <span className="text-2xl">{x.emoji}</span>
            {x.label}
          </button>
        ))}
      </div>
      {t && (
        <div key={t.id} className="mt-5 animate-fade-up rounded-2xl bg-white p-4 text-[oklch(0.24_0.06_178)] [animation-duration:0.25s]">
          <p className="text-sm">„{t.message}“</p>
          {t.best ? (
            <Link href={`/nabidky/${t.best.slug}`} className="mt-3 flex items-center gap-3 rounded-xl bg-[oklch(0.97_0.01_165)] p-3">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold">{t.best.title}</span>
                <span className="text-xs opacity-70">{t.count} {t.count === 1 ? "nabídka" : t.count < 5 ? "nabídky" : "nabídek"} v kategorii</span>
              </span>
              <span className="rounded-full bg-[oklch(0.89_0.18_132)] px-2.5 py-1 text-xs font-bold">{t.best.reward}</span>
              <ArrowRight className="size-4" />
            </Link>
          ) : (
            <p className="mt-2 text-xs opacity-70">Nové nabídky brzy přidám.</p>
          )}
        </div>
      )}
    </div>
  );
}
