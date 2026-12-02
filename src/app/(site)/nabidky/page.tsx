import { Search, SearchX } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { OfferCard } from "@/components/offers/offer-card";
import { SuggestProgram } from "@/components/referrals/suggest-program";
import { EmptyState } from "@/components/ui/empty-state";
import { getCurrentUser } from "@/lib/auth";
import { CATEGORIES, category as categoryOf } from "@/lib/constants";
import { formatMoney } from "@/lib/format";
import { getAvailableTotal, getOffers, type OfferSort } from "@/lib/offers";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Bonusy za doporučení" };

const SORTS: { id: OfferSort; label: string }[] = [
  { id: "recommended", label: "Doporučené" },
  { id: "reward", label: "Nejvyšší bonus" },
  { id: "fastest", label: "Nejrychlejší" },
  { id: "newest", label: "Nejnovější" },
];

export default async function OffersPage({ searchParams }: PageProps<"/nabidky">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "";
  const cat = typeof sp.kategorie === "string" && CATEGORIES.some((c) => c.id === sp.kategorie) ? sp.kategorie : "";
  const sort = (SORTS.find((s) => s.id === sp.razeni)?.id ?? "recommended") as OfferSort;
  const showAll = sp.vse === "1";

  const user = await getCurrentUser();
  const [offers, available] = await Promise.all([
    getOffers({ userId: user?.id, category: cat || undefined, q: q || undefined, sort }),
    getAvailableTotal(user?.id),
  ]);
  // logged-in users see what they can still do first; finished ones go to the end
  const visible = showAll || !user ? offers : offers.filter((o) => o.claimStatus !== "approved");
  const hiddenDone = offers.length - visible.length;

  const href = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const next = {
      q: q || undefined,
      kategorie: cat || undefined,
      razeni: sort !== "recommended" ? sort : undefined,
      vse: showAll ? "1" : undefined,
      ...patch,
    };
    for (const [k, v] of Object.entries(next)) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `/nabidky?${s}` : "/nabidky";
  };
  const chip = "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors";

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {cat ? categoryOf(cat).label : "Bonusy za doporučení"}
          </h1>
          <p className="mt-2 text-muted-fg">
            {user ? "Ještě můžeš získat " : "Celkem můžeš získat "}
            <strong className="text-money">{formatMoney(available.sum)}</strong> v bonusech z {available.count} programů — za
            registraci přes doporučení.
          </p>
        </div>
        <form action="/nabidky" className="relative w-full lg:max-w-sm">
          {cat && <input type="hidden" name="kategorie" value={cat} />}
          <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-fg" />
          <input
            name="q"
            defaultValue={q}
            placeholder="Hledej banku, aplikaci, službu…"
            className="h-12 w-full rounded-full border border-border bg-card pr-4 pl-11 text-sm shadow-[var(--shadow-soft)] focus:border-brand focus:ring-4 focus:ring-[color-mix(in_oklch,var(--brand)_18%,transparent)] focus:outline-none"
          />
        </form>
      </div>

      <div className="scrollbar-none -mx-4 mt-6 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
        <Link href={href({ kategorie: undefined })} className={cn(chip, !cat ? "border-fg bg-fg text-bg" : "border-border hover:bg-muted")}>
          Vše
        </Link>
        {CATEGORIES.map((c) => (
          <Link
            key={c.id}
            href={href({ kategorie: c.id })}
            className={cn(chip, cat === c.id ? "border-fg bg-fg text-bg" : "border-border hover:bg-muted")}
          >
            <span>{c.emoji}</span> {c.short}
          </Link>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted-fg">Řadit:</span>
        {SORTS.map((s) => (
          <Link
            key={s.id}
            href={href({ razeni: s.id === "recommended" ? undefined : s.id })}
            className={cn(
              "rounded-full px-3 py-1 font-medium transition-colors",
              sort === s.id ? "bg-brand-soft text-brand" : "text-muted-fg hover:text-fg",
            )}
          >
            {s.label}
          </Link>
        ))}
      </div>

      <div className="mt-8">
        {visible.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title={q ? `Pro „${q}“ jsme nic nenašli` : hiddenDone ? "Všechno tady máš splněné 🎉" : "Zatím tu nic není"}
            description={hiddenDone ? "Nové programy přidáváme pravidelně." : "Zkus jinou kategorii, nebo nám službu navrhni níže."}
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((o) => (
              <OfferCard key={o.id} offer={o} />
            ))}
          </div>
        )}
        {hiddenDone > 0 && (
          <p className="mt-6 text-center text-sm text-muted-fg">
            {hiddenDone} splněných programů skryto ·{" "}
            <Link href={href({ vse: "1" })} className="font-medium text-brand hover:underline">
              Zobrazit vše
            </Link>
          </p>
        )}
      </div>

      <div className="mt-14">
        <SuggestProgram />
      </div>
    </div>
  );
}
