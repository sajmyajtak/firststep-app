import { and, desc, eq, gte, sql } from "drizzle-orm";
import { qc } from "@/lib/db/sql";
import {
  CheckCircle2,
  Circle,
  CreditCard,
  Heart,
  MessageSquare,
  Plus,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FlashToast } from "@/components/common/flash-toast";
import { RevenueChart } from "@/components/studio/revenue-chart";
import { StatTile } from "@/components/studio/stat-tile";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { requireCreator } from "@/lib/auth";
import { db } from "@/lib/db";
import { comments, memberships, payments, postLikes, posts, tiers, users } from "@/lib/db/schema";
import { formatMonth, formatNumber, formatPrice, timeAgo } from "@/lib/format";
import { processDemoRenewals } from "@/lib/payments";
import { getCreatorTiers } from "@/lib/queries";

export const metadata: Metadata = { title: "Studio" };

function pctDelta(cur: number, prev: number) {
  if (prev === 0) return cur === 0 ? 0 : null;
  return ((cur - prev) / prev) * 100;
}

export default async function StudioOverview() {
  const { user, creator } = await requireCreator();
  await processDemoRenewals({ creatorId: creator.id });

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfPrev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const chartStart = new Date(now.getFullYear(), now.getMonth() - 11, 1);

  const likesExpr = sql<number>`(select count(*) from ${postLikes} where ${qc(postLikes.postId)} = ${qc(posts.id)})`.mapWith(
    Number,
  );

  const [mrrRow, memberCounts, paymentRows, tierRows, recentMembers, recentComments, topPosts, postCount] =
    await Promise.all([
      db
        .select({ mrr: sql<number>`coalesce(sum(${tiers.price}), 0)`.mapWith(Number) })
        .from(memberships)
        .innerJoin(tiers, eq(tiers.id, memberships.tierId))
        .where(
          and(
            eq(memberships.creatorId, creator.id),
            eq(memberships.status, "active"),
            eq(memberships.cancelAtPeriodEnd, false),
          ),
        ),
      db
        .select({
          total: sql<number>`count(*)`.mapWith(Number),
          paid: sql<number>`sum(case when ${memberships.tierId} is not null then 1 else 0 end)`.mapWith(Number),
          newThis: sql<number>`sum(case when ${memberships.createdAt} >= ${startOfMonth.getTime()} then 1 else 0 end)`.mapWith(
            Number,
          ),
          newPrev: sql<number>`sum(case when ${memberships.createdAt} >= ${startOfPrev.getTime()} and ${memberships.createdAt} < ${startOfMonth.getTime()} then 1 else 0 end)`.mapWith(
            Number,
          ),
        })
        .from(memberships)
        .where(and(eq(memberships.creatorId, creator.id), eq(memberships.status, "active"))),
      db
        .select({ amount: payments.amount, fee: payments.fee, createdAt: payments.createdAt })
        .from(payments)
        .where(
          and(
            eq(payments.creatorId, creator.id),
            eq(payments.status, "succeeded"),
            gte(payments.createdAt, chartStart),
          ),
        ),
      getCreatorTiers(creator.id, true),
      db
        .select({
          id: memberships.id,
          createdAt: memberships.createdAt,
          name: users.name,
          avatarUrl: users.avatarUrl,
          userId: users.id,
          tierName: tiers.name,
          tierPrice: tiers.price,
        })
        .from(memberships)
        .innerJoin(users, eq(users.id, memberships.userId))
        .leftJoin(tiers, eq(tiers.id, memberships.tierId))
        .where(eq(memberships.creatorId, creator.id))
        .orderBy(desc(memberships.createdAt))
        .limit(6),
      db
        .select({
          id: comments.id,
          body: comments.body,
          createdAt: comments.createdAt,
          name: users.name,
          avatarUrl: users.avatarUrl,
          postId: posts.id,
          postTitle: posts.title,
        })
        .from(comments)
        .innerJoin(posts, eq(posts.id, comments.postId))
        .innerJoin(users, eq(users.id, comments.userId))
        .where(and(eq(posts.creatorId, creator.id), sql`${comments.userId} != ${user.id}`))
        .orderBy(desc(comments.createdAt))
        .limit(5),
      db
        .select({
          id: posts.id,
          title: posts.title,
          publishedAt: posts.publishedAt,
          likes: likesExpr,
          comments: sql<number>`(select count(*) from ${comments} where ${qc(comments.postId)} = ${qc(posts.id)})`.mapWith(
            Number,
          ),
        })
        .from(posts)
        .where(eq(posts.creatorId, creator.id))
        .orderBy(desc(likesExpr))
        .limit(4),
      db.$count(posts, eq(posts.creatorId, creator.id)),
    ]);

  const mrr = mrrRow[0]?.mrr ?? 0;
  const counts = memberCounts[0] ?? { total: 0, paid: 0, newThis: 0, newPrev: 0 };

  // monthly net revenue for the chart
  const months = Array.from({ length: 12 }, (_, i) => new Date(now.getFullYear(), now.getMonth() - 11 + i, 1));
  const buckets = months.map(() => ({ value: 0, count: 0 }));
  for (const p of paymentRows) {
    const idx =
      (p.createdAt.getFullYear() - chartStart.getFullYear()) * 12 + p.createdAt.getMonth() - chartStart.getMonth();
    if (idx >= 0 && idx < 12) {
      buckets[idx]!.value += (p.amount - p.fee) / 100;
      buckets[idx]!.count += 1;
    }
  }
  const monthLong = new Intl.DateTimeFormat("cs-CZ", { month: "long", year: "numeric" });
  const chartData = months.map((m, i) => ({
    label: formatMonth(m),
    fullLabel: monthLong.format(m),
    value: Math.round(buckets[i]!.value),
    count: buckets[i]!.count,
  }));
  const thisMonth = buckets[11]!.value;
  const prevMonth = buckets[10]!.value;
  const yearTotal = buckets.reduce((s, b) => s + b.value, 0);

  const activeTiers = tierRows.filter((t) => !t.isArchived);
  const maxTierMembers = Math.max(1, ...activeTiers.map((t) => t.memberCount));

  const checklist = [
    { done: !!creator.avatarUrl && !!creator.coverUrl, label: "Přidej profilovou fotku a úvodní obrázek", href: "/studio/page" },
    { done: creator.about.length > 20, label: "Napiš něco o sobě", href: "/studio/page" },
    { done: activeTiers.length > 0, label: "Vytvoř první členskou úroveň", href: "/studio/tiers/new" },
    { done: postCount > 0, label: "Publikuj první příspěvek", href: "/studio/posts/new" },
  ];
  const checklistDone = checklist.filter((c) => c.done).length;

  return (
    <>
      <Suspense>
        <FlashToast messages={{ welcome: "Tvoje stránka je připravená! 🎉" }} />
      </Suspense>
      <PageHeader
        title={`Ahoj, ${user.name.split(" ")[0]}`}
        description="Tady je přehled toho, jak se daří tvé tvorbě."
        actions={
          <ButtonLink href="/studio/posts/new">
            <Plus /> Nový příspěvek
          </ButtonLink>
        }
      />

      {checklistDone < checklist.length && (
        <Card className="mb-6 overflow-hidden">
          <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
            <div className="sm:w-64">
              <p className="font-semibold">Dokonči svou stránku</p>
              <p className="mt-1 text-sm text-muted-fg">
                {checklistDone} z {checklist.length} hotovo
              </p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-brand transition-all"
                  style={{ width: `${(checklistDone / checklist.length) * 100}%` }}
                />
              </div>
            </div>
            <ul className="grid flex-1 gap-2 sm:grid-cols-2">
              {checklist.map((c) => (
                <li key={c.label}>
                  <Link
                    href={c.href}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition-colors hover:bg-muted"
                  >
                    {c.done ? (
                      <CheckCircle2 className="size-5 shrink-0 text-success" />
                    ) : (
                      <Circle className="size-5 shrink-0 text-muted-fg" />
                    )}
                    <span className={c.done ? "text-muted-fg line-through" : ""}>{c.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Měsíční opakovaný příjem" value={formatPrice(mrr)} icon={TrendingUp} />
        <StatTile
          label="Čistý příjem tento měsíc"
          value={formatPrice(Math.round(thisMonth) * 100)}
          delta={pctDelta(thisMonth, prevMonth)}
          icon={Wallet}
        />
        <StatTile label="Platící členové" value={formatNumber(counts.paid)} icon={CreditCard} />
        <StatTile
          label="Noví členové tento měsíc"
          value={formatNumber(counts.newThis)}
          delta={pctDelta(counts.newThis, counts.newPrev)}
          icon={UserPlus}
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_340px]">
        <Card>
          <CardHeader className="flex-row items-start justify-between">
            <div>
              <CardTitle>Čistý příjem po měsících</CardTitle>
              <CardDescription>Posledních 12 měsíců, po odečtení poplatku platformy</CardDescription>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted-fg">Celkem za rok</p>
              <p className="text-lg font-semibold">{formatPrice(Math.round(yearTotal) * 100)}</p>
            </div>
          </CardHeader>
          <CardContent>
            <RevenueChart data={chartData} title="Čistý příjem po měsících za posledních 12 měsíců" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Členové podle úrovní</CardTitle>
            <CardDescription>
              {formatNumber(counts.total)} celkem · {formatNumber(counts.total - counts.paid)} zdarma
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {activeTiers.length === 0 ? (
              <div className="text-sm text-muted-fg">
                Zatím nemáš žádné úrovně.{" "}
                <Link href="/studio/tiers/new" className="font-medium text-brand hover:underline">
                  Vytvořit
                </Link>
              </div>
            ) : (
              activeTiers.map((t) => (
                <div key={t.id}>
                  <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm">
                    <span className="truncate font-medium">{t.name}</span>
                    <span className="shrink-0 tabular-nums text-muted-fg">
                      {t.memberCount} · {formatPrice(t.price)}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-brand"
                      style={{ width: `${(t.memberCount / maxTierMembers) * 100}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Noví členové</CardTitle>
            <Link href="/studio/members" className="text-xs font-medium text-brand hover:underline">
              Všichni
            </Link>
          </CardHeader>
          <CardContent>
            {recentMembers.length === 0 ? (
              <p className="text-sm text-muted-fg">Zatím žádní členové. Sdílej odkaz na svou stránku!</p>
            ) : (
              <ul className="-mx-2 flex flex-col">
                {recentMembers.map((m) => (
                  <li key={m.id} className="flex items-center gap-3 rounded-xl px-2 py-2">
                    <Avatar src={m.avatarUrl} name={m.name} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{m.name}</p>
                      <p className="truncate text-xs text-muted-fg">{timeAgo(m.createdAt)}</p>
                    </div>
                    {m.tierName ? <Badge variant="brand">{m.tierName}</Badge> : <Badge>Zdarma</Badge>}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Nejnovější komentáře</CardTitle>
          </CardHeader>
          <CardContent>
            {recentComments.length === 0 ? (
              <p className="text-sm text-muted-fg">Zatím žádné komentáře.</p>
            ) : (
              <ul className="-mx-2 flex flex-col">
                {recentComments.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`/posts/${c.postId}#comments`}
                      className="flex gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-muted"
                    >
                      <Avatar src={c.avatarUrl} name={c.name} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-sm">
                          <span className="font-medium">{c.name}</span>{" "}
                          <span className="text-muted-fg">u „{c.postTitle}“</span>
                        </p>
                        <p className="line-clamp-2 text-xs text-muted-fg">{c.body}</p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Nejúspěšnější příspěvky</CardTitle>
            <Link href="/studio/posts" className="text-xs font-medium text-brand hover:underline">
              Všechny
            </Link>
          </CardHeader>
          <CardContent>
            {topPosts.length === 0 ? (
              <p className="text-sm text-muted-fg">Zatím žádné příspěvky.</p>
            ) : (
              <ul className="-mx-2 flex flex-col">
                {topPosts.map((p) => (
                  <li key={p.id}>
                    <Link href={`/posts/${p.id}`} className="block rounded-xl px-2 py-2 transition-colors hover:bg-muted">
                      <p className="line-clamp-1 text-sm font-medium">{p.title}</p>
                      <p className="mt-0.5 flex items-center gap-3 text-xs text-muted-fg">
                        <span className="inline-flex items-center gap-1">
                          <Heart className="size-3" /> {p.likes}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MessageSquare className="size-3" /> {p.comments}
                        </span>
                        <span>{timeAgo(p.publishedAt)}</span>
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <p className="mt-6 flex items-center gap-2 text-xs text-muted-fg">
        <Users className="size-3.5" /> Statistiky se počítají z aktivních členství a úspěšných plateb.
      </p>
    </>
  );
}

