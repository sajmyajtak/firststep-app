import {
  CalendarDays,
  Check,
  ExternalLink,
  FileText,
  MessageCircle,
  PenSquare,
  Plus,
  Settings2,
  Users,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { joinFreeAction } from "@/actions/membership";
import { ActionButton } from "@/components/common/action-button";
import { FlashToast } from "@/components/common/flash-toast";
import { Cover } from "@/components/content/cover";
import { PostBody } from "@/components/content/post-body";
import { PostCard } from "@/components/content/post-card";
import { ShareButton } from "@/components/content/share-button";
import { Tabs } from "@/components/content/tabs";
import { TierCard } from "@/components/content/tier-card";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { effectiveTierPrice, isActiveMember } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import { categoryLabel, RESERVED_SLUGS } from "@/lib/constants";
import { formatDate, formatNumber, formatPrice, plural } from "@/lib/format";
import {
  getCreatorBySlug,
  getCreatorStats,
  getCreatorTiers,
  getPosts,
  getViewerMembership,
} from "@/lib/queries";
import { safeHref } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const creator = await getCreatorBySlug(decodeURIComponent(slug));
  if (!creator) return { title: "Stránka nenalezena" };
  return { title: creator.name, description: creator.headline };
}

const POSTS_PAGE = 10;

export default async function CreatorPage({ params, searchParams }: PageProps<"/[slug]">) {
  const { slug: rawSlug } = await params;
  const slug = decodeURIComponent(rawSlug);
  if (RESERVED_SLUGS.has(slug)) notFound();
  const creator = await getCreatorBySlug(slug);
  if (!creator) notFound();

  const sp = await searchParams;
  const tab = sp.tab === "posts" || sp.tab === "about" ? sp.tab : "home";
  const postFilter = sp.filter === "public" || sp.filter === "members" ? sp.filter : "all";
  const page = Math.max(1, Number(sp.page) || 1);

  const user = await getCurrentUser();
  const isOwner = user?.id === creator.userId;
  if (!creator.isPublished && !isOwner) notFound();

  const [stats, tiers, membership] = await Promise.all([
    getCreatorStats(creator.id),
    getCreatorTiers(creator.id),
    getViewerMembership(user?.id, creator.id),
  ]);

  const posts = await getPosts({
    viewerId: user?.id,
    creatorId: creator.id,
    pinnedFirst: true,
    access: tab === "posts" && postFilter === "public" ? "public" : undefined,
    excludePublic: tab === "posts" && postFilter === "members",
    limit: tab === "home" ? 5 : POSTS_PAGE + 1,
    offset: tab === "posts" ? (page - 1) * POSTS_PAGE : 0,
  });
  const visiblePosts = posts.slice(0, tab === "home" ? 5 : POSTS_PAGE);
  const hasMore = tab === "posts" && posts.length > POSTS_PAGE;

  const member = isActiveMember(membership);
  const paidPrice = effectiveTierPrice(membership);
  const accent = creator.accentColor;
  const topTier =
    tiers.length > 1 ? tiers.reduce((a, b) => (b.memberCount > a.memberCount ? b : a), tiers[0]!) : null;

  const tierState = (t: (typeof tiers)[number]) => {
    if (isOwner) return "owner" as const;
    if (!user) return "guest" as const;
    if (membership?.tierId === t.id && paidPrice != null && !membership.cancelAtPeriodEnd) return "current" as const;
    if (t.maxMembers && t.memberCount >= t.maxMembers) return "full" as const;
    if (paidPrice != null) return "switch" as const;
    return "join" as const;
  };

  const base = `/${creator.slug}`;

  return (
    <div className="pb-10">
      <Suspense>
        <FlashToast messages={{ welcome: `Vítej mezi členy ${creator.name}! 🎉` }} />
      </Suspense>

      <div className="mx-auto max-w-7xl sm:px-6 sm:pt-6">
        <Cover src={creator.coverUrl} accent={accent} className="h-48 sm:h-72 sm:rounded-3xl">
          <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />
        </Cover>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-6 sm:px-6">
          <Avatar src={creator.avatarUrl} name={creator.name} size="2xl" ring className="-mt-16 shadow-[var(--shadow-lift)]" />
          <div className="min-w-0 flex-1 sm:pt-5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{creator.name}</h1>
              {!creator.isPublished && <Badge variant="warning">Nepublikováno</Badge>}
            </div>
            <p className="mt-1.5 text-base text-muted-fg sm:text-lg">{creator.headline}</p>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted-fg">
              <span className="inline-flex items-center gap-1.5">
                <Users className="size-4" />
                <strong className="font-semibold text-fg">{formatNumber(stats.members)}</strong>
                {plural(stats.members, ["člen", "členové", "členů"])}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <FileText className="size-4" />
                <strong className="font-semibold text-fg">{formatNumber(stats.posts)}</strong>
                {plural(stats.posts, ["příspěvek", "příspěvky", "příspěvků"])}
              </span>
              <Link href={`/explore?category=${creator.category}`} className="hover:text-fg">
                {categoryLabel(creator.category)}
              </Link>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:pt-6">
            {isOwner ? (
              <>
                <ButtonLink href="/studio/posts/new" style={{ background: accent }} className="text-white">
                  <Plus /> Nový příspěvek
                </ButtonLink>
                <ButtonLink href="/studio/page" variant="outline">
                  <Settings2 /> Upravit stránku
                </ButtonLink>
              </>
            ) : member ? (
              <>
                <Badge variant="success" className="h-10 rounded-full px-4 text-sm">
                  <Check className="!size-4" /> {membership?.tierName ?? "Bezplatný člen"}
                </Badge>
                <ButtonLink href={`/messages/${creator.userId}`} variant="outline">
                  <MessageCircle /> Napsat zprávu
                </ButtonLink>
              </>
            ) : (
              <>
                <ButtonLink href="#clenstvi" style={{ background: accent }} className="text-white">
                  Stát se členem
                </ButtonLink>
                {user ? (
                  <ActionButton
                    variant="outline"
                    action={joinFreeAction.bind(null, creator.id)}
                    successMessage="Teď sleduješ tuto tvorbu zdarma"
                  >
                    Sledovat zdarma
                  </ActionButton>
                ) : (
                  <ButtonLink href={`/login?next=${encodeURIComponent(base)}`} variant="outline">
                    Sledovat zdarma
                  </ButtonLink>
                )}
              </>
            )}
            <ShareButton path={base} title={creator.name} />
          </div>
        </div>

        <Tabs
          className="mt-8"
          active={tab}
          items={[
            { id: "home", label: "Domů", href: base },
            { id: "posts", label: "Příspěvky", href: `${base}?tab=posts`, count: stats.posts },
            { id: "about", label: "O tvůrci", href: `${base}?tab=about` },
          ]}
        />

        {tab === "home" && (
          <div className="mt-8 flex flex-col gap-12">
            <section id="clenstvi" className="scroll-mt-24">
              <div className="mb-5 flex items-end justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">Vyber si členství</h2>
                  <p className="mt-1 text-sm text-muted-fg">
                    Podpoř {creator.name} měsíčním příspěvkem a odemkni exkluzivní obsah.
                  </p>
                </div>
              </div>
              {tiers.length === 0 ? (
                <EmptyState
                  icon={Users}
                  title="Zatím žádné úrovně"
                  description={isOwner ? "Vytvoř první členskou úroveň ve Studiu." : "Tvůrce zatím nenabízí placené členství."}
                  action={isOwner ? <ButtonLink href="/studio/tiers/new">Vytvořit úroveň</ButtonLink> : undefined}
                />
              ) : (
                <div className="grid gap-5 pt-3 sm:grid-cols-2 lg:grid-cols-3">
                  {tiers.map((t) => (
                    <TierCard
                      key={t.id}
                      tier={t}
                      accent={accent}
                      highlighted={topTier?.id === t.id && t.memberCount > 0}
                      state={tierState(t)}
                    />
                  ))}
                </div>
              )}
            </section>

            <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
              <section>
                <div className="mb-5 flex items-center justify-between">
                  <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">Nejnovější příspěvky</h2>
                  {stats.posts > 5 && (
                    <Link href={`${base}?tab=posts`} className="text-sm font-medium text-brand hover:underline">
                      Zobrazit vše
                    </Link>
                  )}
                </div>
                <PostList posts={visiblePosts} isOwner={isOwner} />
              </section>
              <aside className="flex flex-col gap-5">
                <AboutCard creator={creator} compact />
              </aside>
            </div>
          </div>
        )}

        {tab === "posts" && (
          <div className="mx-auto mt-8 max-w-2xl">
            <div className="mb-5 flex rounded-full bg-muted p-1 text-sm">
              {(
                [
                  ["all", "Vše"],
                  ["public", "Veřejné"],
                  ["members", "Pro členy"],
                ] as const
              ).map(([id, label]) => (
                <Link
                  key={id}
                  href={id === "all" ? `${base}?tab=posts` : `${base}?tab=posts&filter=${id}`}
                  scroll={false}
                  className={`flex-1 rounded-full px-3 py-1.5 text-center font-medium transition-colors ${
                    postFilter === id ? "bg-card text-fg shadow-sm" : "text-muted-fg"
                  }`}
                >
                  {label}
                </Link>
              ))}
            </div>
            <PostList posts={visiblePosts} isOwner={isOwner} />
            <div className="mt-6 flex justify-center gap-2">
              {page > 1 && (
                <ButtonLink href={`${base}?tab=posts&page=${page - 1}${postFilter !== "all" ? `&filter=${postFilter}` : ""}`} variant="outline">
                  Novější
                </ButtonLink>
              )}
              {hasMore && (
                <ButtonLink href={`${base}?tab=posts&page=${page + 1}${postFilter !== "all" ? `&filter=${postFilter}` : ""}`} variant="outline">
                  Starší příspěvky
                </ButtonLink>
              )}
            </div>
          </div>
        )}

        {tab === "about" && (
          <div className="mx-auto mt-8 grid max-w-5xl gap-6 lg:grid-cols-[1fr_300px]">
            <Card className="p-6 sm:p-8">
              <h2 className="text-xl font-semibold tracking-tight">O tvůrci</h2>
              {creator.about ? (
                <PostBody text={creator.about} className="mt-4" />
              ) : (
                <p className="mt-4 text-muted-fg">Tvůrce o sobě zatím nic nenapsal.</p>
              )}
            </Card>
            <div className="flex flex-col gap-5">
              <Card className="p-5">
                <h3 className="font-semibold">V číslech</h3>
                <dl className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-muted p-3">
                    <dt className="text-xs text-muted-fg">Členové</dt>
                    <dd className="text-xl font-semibold">{formatNumber(stats.members)}</dd>
                  </div>
                  <div className="rounded-xl bg-muted p-3">
                    <dt className="text-xs text-muted-fg">Příspěvky</dt>
                    <dd className="text-xl font-semibold">{formatNumber(stats.posts)}</dd>
                  </div>
                </dl>
                <p className="mt-4 flex items-center gap-2 text-sm text-muted-fg">
                  <CalendarDays className="size-4" /> Na FirstStep od {formatDate(creator.createdAt)}
                </p>
                {tiers.length > 0 && (
                  <p className="mt-2 text-sm text-muted-fg">Členství od {formatPrice(tiers[0]!.price)} / měsíc</p>
                )}
              </Card>
              {creator.links.length > 0 && <LinksCard links={creator.links} />}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function PostList({ posts, isOwner }: { posts: Awaited<ReturnType<typeof getPosts>>; isOwner: boolean }) {
  if (posts.length === 0) {
    return (
      <EmptyState
        icon={PenSquare}
        title="Zatím žádné příspěvky"
        description={isOwner ? "Napiš svůj první příspěvek a dej členům vědět, co chystáš." : "Brzy tu něco přibude."}
        action={isOwner ? <ButtonLink href="/studio/posts/new">Napsat příspěvek</ButtonLink> : undefined}
      />
    );
  }
  return (
    <div className="flex flex-col gap-5">
      {posts.map((p) => (
        <PostCard key={p.id} post={p} showCreator={false} />
      ))}
    </div>
  );
}

function AboutCard({
  creator,
  compact,
}: {
  creator: NonNullable<Awaited<ReturnType<typeof getCreatorBySlug>>>;
  compact?: boolean;
}) {
  return (
    <>
      <Card className="p-5">
        <h3 className="font-semibold">O tvůrci</h3>
        {creator.about ? (
          <>
            <p className="mt-2 line-clamp-6 text-sm leading-relaxed whitespace-pre-line text-muted-fg">{creator.about}</p>
            {compact && (
              <Link href={`/${creator.slug}?tab=about`} className="mt-2 inline-block text-sm font-medium text-brand hover:underline">
                Číst víc
              </Link>
            )}
          </>
        ) : (
          <p className="mt-2 text-sm text-muted-fg">Zatím bez popisu.</p>
        )}
      </Card>
      {creator.links.length > 0 && <LinksCard links={creator.links} />}
    </>
  );
}

function LinksCard({ links }: { links: { label: string; url: string }[] }) {
  return (
    <Card className="p-5">
      <h3 className="font-semibold">Odkazy</h3>
      <ul className="-mx-2 mt-2">
        {links.map((l) => (
          <li key={l.url}>
            <a
              href={safeHref(l.url)}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="flex items-center justify-between gap-2 rounded-xl px-2 py-2 text-sm transition-colors hover:bg-muted"
            >
              <span className="truncate">{l.label}</span>
              <ExternalLink className="size-3.5 shrink-0 text-muted-fg" />
            </a>
          </li>
        ))}
      </ul>
    </Card>
  );
}
