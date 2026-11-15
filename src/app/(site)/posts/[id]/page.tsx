import { asc, eq } from "drizzle-orm";
import { ArrowLeft, MessageCircle, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteCommentAction } from "@/actions/engagement";
import { ActionButton } from "@/components/common/action-button";
import { AccessBadge } from "@/components/content/access-badge";
import { CommentForm } from "@/components/content/comment-form";
import { LikeButton } from "@/components/content/like-button";
import { LockedPanel } from "@/components/content/locked-panel";
import { FullGallery, VideoEmbed } from "@/components/content/media";
import { PostBody } from "@/components/content/post-body";
import { ShareButton } from "@/components/content/share-button";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { comments, users } from "@/lib/db/schema";
import { formatDate, timeAgo } from "@/lib/format";
import { getPosts } from "@/lib/queries";

async function loadPost(id: string, viewerId: string | null) {
  const [post] = await getPosts({ postId: id, viewerId, includeScheduled: true, limit: 1 });
  if (!post) return null;
  // scheduled posts are visible only to their creator
  if (post.publishedAt > new Date() && post.creator.userId !== viewerId) return null;
  return post;
}

export async function generateMetadata({ params }: PageProps<"/posts/[id]">): Promise<Metadata> {
  const { id } = await params;
  const user = await getCurrentUser();
  const post = await loadPost(id, user?.id ?? null);
  if (!post) return { title: "Příspěvek nenalezen" };
  return { title: `${post.title} — ${post.creator.name}` };
}

export default async function PostPage({ params }: PageProps<"/posts/[id]">) {
  const { id } = await params;
  const user = await getCurrentUser();
  const post = await loadPost(id, user?.id ?? null);
  if (!post) notFound();
  const isOwner = user?.id === post.creator.userId;

  const [commentRows, more] = await Promise.all([
    post.locked
      ? Promise.resolve([])
      : db
          .select({
            id: comments.id,
            body: comments.body,
            createdAt: comments.createdAt,
            userId: users.id,
            name: users.name,
            avatarUrl: users.avatarUrl,
          })
          .from(comments)
          .innerJoin(users, eq(users.id, comments.userId))
          .where(eq(comments.postId, post.id))
          .orderBy(asc(comments.createdAt))
          .limit(200),
    getPosts({ creatorId: post.creator.id, viewerId: user?.id, limit: 6 }),
  ]);
  const others = more.filter((p) => p.id !== post.id).slice(0, 4);

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[1fr_300px]">
      <div className="min-w-0">
        <Link
          href={`/${post.creator.slug}`}
          className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-muted-fg hover:text-fg"
        >
          <ArrowLeft className="size-4" /> {post.creator.name}
        </Link>

        <article className="overflow-hidden rounded-3xl border border-border bg-card shadow-[var(--shadow-soft)]">
          <div className="p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-fg">
              <AccessBadge access={post.access} tierName={post.minTier?.name} />
              <span>·</span>
              <time dateTime={post.publishedAt.toISOString()}>{formatDate(post.publishedAt)}</time>
              {post.publishedAt > new Date() && <Badge variant="warning">Naplánováno</Badge>}
            </div>
            <h1 className="mt-4 text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-4xl">
              {post.title}
            </h1>
            <Link href={`/${post.creator.slug}`} className="mt-5 inline-flex items-center gap-3">
              <Avatar src={post.creator.avatarUrl} name={post.creator.name} size="md" />
              <div>
                <p className="text-sm font-semibold">{post.creator.name}</p>
                <p className="text-xs text-muted-fg">{timeAgo(post.publishedAt)}</p>
              </div>
            </Link>

            <div className="mt-8 flex flex-col gap-6">
              {post.locked ? (
                <LockedPanel post={post} />
              ) : (
                <>
                  {post.videoUrl && <VideoEmbed url={post.videoUrl} />}
                  {post.body && <PostBody text={post.body} className="text-base sm:text-[17px]" />}
                  <FullGallery images={post.images} />
                </>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1 border-t border-border px-4 py-3 sm:px-6">
            <LikeButton postId={post.id} liked={post.likedByViewer} count={post.likeCount} disabled={post.locked} />
            <a
              href="#comments"
              className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-muted-fg hover:bg-muted hover:text-fg"
            >
              <MessageCircle className="size-[18px]" /> {post.commentCount}
            </a>
            <div className="ml-auto flex items-center gap-2">
              {isOwner && (
                <ButtonLink href={`/studio/posts/${post.id}`} variant="outline" size="sm">
                  Upravit
                </ButtonLink>
              )}
              <ShareButton path={`/posts/${post.id}`} title={post.title} />
            </div>
          </div>
        </article>

        <section id="comments" className="mt-8 scroll-mt-24">
          <h2 className="mb-4 text-lg font-semibold tracking-tight">
            Komentáře <span className="text-muted-fg">{commentRows.length}</span>
          </h2>
          {post.locked ? (
            <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-fg">
              Komentáře vidí jen členové s přístupem k tomuto příspěvku.
            </p>
          ) : (
            <div className="flex flex-col gap-5">
              {user ? (
                <CommentForm postId={post.id} user={{ name: user.name, avatarUrl: user.avatarUrl }} />
              ) : (
                <p className="rounded-2xl border border-dashed border-border p-5 text-center text-sm text-muted-fg">
                  <Link href={`/login?next=/posts/${post.id}`} className="font-medium text-brand hover:underline">
                    Přihlas se
                  </Link>{" "}
                  a zapoj se do diskuze.
                </p>
              )}
              {commentRows.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-fg">Zatím žádné komentáře. Buď první!</p>
              ) : (
                <ul className="flex flex-col gap-4">
                  {commentRows.map((c) => (
                    <li key={c.id} className="group flex gap-3">
                      <Avatar src={c.avatarUrl} name={c.name} size="md" />
                      <div className="min-w-0 flex-1">
                        <div className="rounded-2xl rounded-tl-md bg-muted px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold">{c.name}</span>
                            {c.userId === post.creator.userId && <Badge variant="brand">Tvůrce</Badge>}
                          </div>
                          <p className="mt-1 text-sm leading-relaxed break-words whitespace-pre-line">{c.body}</p>
                        </div>
                        <div className="mt-1 flex items-center gap-3 px-2 text-xs text-muted-fg">
                          <span>{timeAgo(c.createdAt)}</span>
                          {(user?.id === c.userId || isOwner) && (
                            <ActionButton
                              variant="danger-ghost"
                              size="sm"
                              className="h-6 px-2 text-xs opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100"
                              action={deleteCommentAction.bind(null, c.id)}
                              confirm="Opravdu smazat?"
                            >
                              <Trash2 className="!size-3" /> Smazat
                            </ActionButton>
                          )}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>
      </div>

      <aside className="flex flex-col gap-5 lg:pt-11">
        <Card className="overflow-hidden">
          <div className="h-16" style={{ background: `linear-gradient(135deg, ${post.creator.accentColor}, #ff7a45)` }} />
          <div className="px-5 pb-5">
            <Avatar src={post.creator.avatarUrl} name={post.creator.name} size="lg" ring className="-mt-7" />
            <p className="mt-2 font-semibold">{post.creator.name}</p>
            <ButtonLink
              href={`/${post.creator.slug}#clenstvi`}
              size="sm"
              className="mt-4 w-full text-white"
              style={{ background: post.creator.accentColor }}
            >
              Zobrazit členství
            </ButtonLink>
          </div>
        </Card>
        {others.length > 0 && (
          <Card className="p-5">
            <h3 className="font-semibold">Další příspěvky</h3>
            <ul className="-mx-2 mt-2">
              {others.map((p) => (
                <li key={p.id}>
                  <Link href={`/posts/${p.id}`} className="block rounded-xl px-2 py-2.5 transition-colors hover:bg-muted">
                    <p className="line-clamp-2 text-sm font-medium">{p.title}</p>
                    <p className="mt-0.5 text-xs text-muted-fg">
                      {timeAgo(p.publishedAt)} {p.locked && "· 🔒"}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </aside>
    </div>
  );
}
