import { Search, SearchX } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CreatorCard } from "@/components/content/creator-card";
import { EmptyState } from "@/components/ui/empty-state";
import { CATEGORIES, categoryLabel } from "@/lib/constants";
import { getCreatorCards } from "@/lib/queries";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Objevuj tvůrce" };

export default async function ExplorePage({ searchParams }: PageProps<"/explore">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "";
  const category = typeof sp.category === "string" ? sp.category : "";
  const sort = sp.sort === "new" ? "new" : "popular";
  const creators = await getCreatorCards({
    search: q || undefined,
    category: category || undefined,
    sort,
    limit: 48,
  });

  const href = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const next = { q: q || undefined, category: category || undefined, sort: sort === "new" ? "new" : undefined, ...patch };
    for (const [k, v] of Object.entries(next)) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `/explore?${s}` : "/explore";
  };

  const chip =
    "shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors";

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="relative overflow-hidden rounded-3xl border border-border bg-card px-6 py-10 shadow-[var(--shadow-soft)] sm:px-10">
        <div className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-[oklch(0.6_0.22_285)] opacity-20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 size-72 rounded-full bg-[oklch(0.7_0.2_340)] opacity-15 blur-3xl" />
        <h1 className="relative text-3xl font-semibold tracking-tight sm:text-4xl">
          {category ? categoryLabel(category) : "Objevuj tvůrce"}
        </h1>
        <p className="relative mt-2 text-muted-fg">Najdi lidi, jejichž tvorba ti dělá radost — a podpoř je.</p>
        <form action="/explore" className="relative mt-6 flex max-w-xl gap-2">
          {category && <input type="hidden" name="category" value={category} />}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-fg" />
            <input
              name="q"
              defaultValue={q}
              placeholder="Jméno, téma, cokoliv…"
              className="h-12 w-full rounded-full border border-border bg-bg pr-4 pl-11 text-sm focus:border-brand focus:ring-4 focus:ring-[color-mix(in_oklch,var(--brand)_18%,transparent)] focus:outline-none"
            />
          </div>
          <button className="h-12 rounded-full bg-fg px-6 text-sm font-semibold text-bg transition-opacity hover:opacity-90">
            Hledat
          </button>
        </form>
      </div>

      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          <Link
            href={href({ category: undefined })}
            className={cn(chip, !category ? "border-fg bg-fg text-bg" : "border-border hover:bg-muted")}
          >
            Vše
          </Link>
          {CATEGORIES.map((c) => (
            <Link
              key={c.id}
              href={href({ category: c.id })}
              className={cn(chip, category === c.id ? "border-fg bg-fg text-bg" : "border-border hover:bg-muted")}
            >
              {c.emoji} {c.label}
            </Link>
          ))}
        </div>
        <div className="flex shrink-0 rounded-full bg-muted p-1 text-sm sm:ml-auto">
          {(["popular", "new"] as const).map((s) => (
            <Link
              key={s}
              href={href({ sort: s === "new" ? "new" : undefined })}
              className={cn(
                "rounded-full px-3.5 py-1.5 font-medium text-muted-fg transition-colors",
                sort === s && "bg-card text-fg shadow-sm",
              )}
            >
              {s === "popular" ? "Nejpopulárnější" : "Nejnovější"}
            </Link>
          ))}
        </div>
      </div>

      <div className="mt-8">
        {creators.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="Nic jsme nenašli"
            description={q ? `Pro „${q}“ zatím žádný tvůrce neexistuje. Zkus jiný výraz.` : "V této kategorii zatím nikdo není."}
          />
        ) : (
          <>
            {q && (
              <p className="mb-4 text-sm text-muted-fg">
                Výsledky pro <span className="font-semibold text-fg">„{q}“</span> · {creators.length}
              </p>
            )}
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {creators.map((c) => (
                <CreatorCard key={c.id} creator={c} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
