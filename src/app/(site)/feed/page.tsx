import { and, desc, eq } from "drizzle-orm";
import { Compass, Rss } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FlashToast } from "@/components/common/flash-toast";
import { CreatorCard } from "@/components/content/creator-card";
import { PostCard } from "@/components/content/post-card";
import { Avatar } from "@/components/ui/avatar";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { creators, memberships, tiers } from "@/lib/db/schema";
import { getCreatorCards, getPosts } from "@/lib/queries";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Můj feed" };

const PAGE_SIZE = 10;

export default async function FeedPage({ searchParams }: PageProps<"/feed">) {
  const user = await requireUser("/feed");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const filter = sp.filter === "unlocked" ? "unlocked" : "all";

  const myMemberships = await db
    .select({
      creatorId: creators.id,
      slug: creators.slug,
      name: creators.name,
      avatarUrl: creators.avatarUrl,
      accentColor: creators.accentColor,
      tierName: tiers.name,
    })
    .from(memberships)
    .innerJoin(creators, eq(creators.id, memberships.creatorId))
    .leftJoin(tiers, eq(tiers.id, memberships.tierId))
    .where(and(eq(memberships.userId, user.id), eq(memberships.status, "active")))
    .orderBy(desc(memberships.updatedAt));

  const creatorIds = myMemberships.map((m) => m.creatorId);
  const [allPosts, suggestions] = await Promise.all([
    getPosts({
      viewerId: user.id,
      creatorIds,
      limit: filter === "unlocked" ? 100 : PAGE_SIZE + 1,
      offset: filter === "unlocked" ? 0 : (page - 1) * PAGE_SIZE,
    }),
    getCreatorCards({ excludeIds: creatorIds, sort: "popular", limit: 4 }),
  ]);
  const filtered = filter === "unlocked" ? allPosts.filter((p) => !p.locked) : allPosts;
  const posts = filter === "unlocked" ? filtered : filtered.slice(0, PAGE_SIZE);
  const hasMore = filter === "all" && allPosts.length > PAGE_SIZE;

  return (
    <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[1fr_340px]">
      <Suspense>
        <FlashToast messages={{ welcome: `Vítej, ${user.name.split(" ")[0]}! 🎉` }} />
      </Suspense>
      <div className="mx-auto w-full max-w-2xl lg:mx-0 lg:max-w-none">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Ahoj, {user.name.split(" ")[0]} 👋</h1>
            <p className="mt-1 text-sm text-muted-fg">Novinky od tvůrců, které podporuješ.</p>
          </div>
          {creatorIds.length > 0 && (
            <div className="flex shrink-0 rounded-full bg-muted p-1 text-sm">
              {(["all", "unlocked"] as const).map((f) => (
                <Link
                  key={f}
                  href={f === "all" ? "/feed" : "/feed?filter=unlocked"}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 font-medium text-muted-fg transition-colors",
                    filter === f && "bg-card text-fg shadow-sm",
                  )}
                >
                  {f === "all" ? "Vše" : "Odemčené"}
                </Link>
              ))}
            </div>
          )}
        </div>

        {myMemberships.length > 0 && (
          <div className="scrollbar-none -mx-4 mb-6 flex gap-4 overflow-x-auto px-4 pb-1 lg:hidden">
            {myMemberships.map((m) => (
              <Link key={m.creatorId} href={`/${m.slug}`} className="flex w-16 shrink-0 flex-col items-center gap-1.5">
                <span className="rounded-full p-0.5" style={{ background: `linear-gradient(135deg, ${m.accentColor}, #ff7a45)` }}>
                  <Avatar src={m.avatarUrl} name={m.name} size="lg" className="ring-2 ring-bg" />
                </span>
                <span className="w-full truncate text-center text-[11px] text-muted-fg">{m.name.split(" ")[0]}</span>
              </Link>
            ))}
          </div>
        )}

        {creatorIds.length === 0 ? (
          <div className="space-y-8">
            <EmptyState
              icon={Rss}
              title="Tvůj feed je zatím prázdný"
              description="Připoj se k tvůrcům — zdarma nebo s předplatným — a jejich příspěvky se ti začnou zobrazovat tady."
              action={
                <ButtonLink href="/explore">
                  <Compass /> Objevit tvůrce
                </ButtonLink>
              }
            />
            {suggestions.length > 0 && (
              <div>
                <h2 className="mb-4 text-lg font-semibold tracking-tight">Mohlo by se ti líbit</h2>
                <div className="grid gap-5 sm:grid-cols-2">
                  {suggestions.map((c) => (
                    <CreatorCard key={c.id} creator={c} />
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : posts.length === 0 ? (
          <EmptyState
            icon={Rss}
            title={filter === "unlocked" ? "Žádné odemčené příspěvky" : "Zatím tu nic není"}
            description="Tvůrci, které podporuješ, zatím nic nepublikovali."
          />
        ) : (
          <div className="flex flex-col gap-5">
            {posts.map((p) => (
              <PostCard key={p.id} post={p} />
            ))}
            <div className="flex justify-center gap-2 pt-2">
              {page > 1 && (
                <ButtonLink href={`/feed?page=${page - 1}`} variant="outline">
                  Novější
                </ButtonLink>
              )}
              {hasMore && (
                <ButtonLink href={`/feed?page=${page + 1}`} variant="outline">
                  Starší příspěvky
                </ButtonLink>
              )}
            </div>
          </div>
        )}
      </div>

      <aside className="hidden flex-col gap-5 lg:flex">
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Tvoje členství</h2>
            <Link href="/memberships" className="text-xs font-medium text-brand hover:underline">
              Spravovat
            </Link>
          </div>
          {myMemberships.length === 0 ? (
            <p className="text-sm text-muted-fg">Zatím žádná.</p>
          ) : (
            <ul className="-mx-2 flex flex-col">
              {myMemberships.map((m) => (
                <li key={m.creatorId}>
                  <Link href={`/${m.slug}`} className="flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-muted">
                    <Avatar src={m.avatarUrl} name={m.name} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{m.name}</p>
                      <p className="truncate text-xs text-muted-fg">{m.tierName ?? "Bezplatné členství"}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
        {suggestions.length > 0 && creatorIds.length > 0 && (
          <Card className="p-5">
            <h2 className="mb-3 font-semibold">Doporučujeme</h2>
            <ul className="-mx-2 flex flex-col">
              {suggestions.map((c) => (
                <li key={c.id}>
                  <Link href={`/${c.slug}`} className="flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-muted">
                    <Avatar src={c.avatarUrl} name={c.name} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{c.name}</p>
                      <p className="truncate text-xs text-muted-fg">{c.headline}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
            <ButtonLink href="/explore" variant="secondary" size="sm" className="mt-3 w-full">
              Objevit další
            </ButtonLink>
          </Card>
        )}
      </aside>
    </div>
  );
}
