import { MessageCircle, Pin } from "lucide-react";
import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { timeAgo } from "@/lib/format";
import type { PostCard as PostCardData } from "@/lib/queries";
import { AccessBadge } from "./access-badge";
import { LikeButton } from "./like-button";
import { LockedPanel } from "./locked-panel";
import { ImageGallery, VideoEmbed } from "./media";

export function PostCard({ post, showCreator = true }: { post: PostCardData; showCreator?: boolean }) {
  return (
    <article className="animate-fade-up overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-soft)]">
      <div className="flex items-center gap-3 px-5 pt-5">
        {showCreator ? (
          <Link href={`/${post.creator.slug}`} className="flex min-w-0 items-center gap-3">
            <Avatar src={post.creator.avatarUrl} name={post.creator.name} size="md" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold hover:underline">{post.creator.name}</p>
              <p className="text-xs text-muted-fg">{timeAgo(post.publishedAt)}</p>
            </div>
          </Link>
        ) : (
          <p className="text-xs text-muted-fg">{timeAgo(post.publishedAt)}</p>
        )}
        <div className="ml-auto flex shrink-0 items-center gap-2">
          {post.isPinned && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-fg">
              <Pin className="size-3.5" /> Připnuto
            </span>
          )}
          <AccessBadge access={post.access} tierName={post.minTier?.name} />
        </div>
      </div>

      <div className="px-5 pt-3 pb-1">
        <Link href={`/posts/${post.id}`} className="block">
          <h2 className="text-lg leading-snug font-semibold tracking-tight hover:underline">{post.title}</h2>
        </Link>
      </div>

      <div className="px-5 pt-2">
        {post.locked ? (
          <LockedPanel post={post} compact />
        ) : (
          <div className="flex flex-col gap-3">
            {post.videoUrl && <VideoEmbed url={post.videoUrl} />}
            {post.images.length > 0 && (
              <Link href={`/posts/${post.id}`}>
                <ImageGallery images={post.images} />
              </Link>
            )}
            {post.excerpt && (
              <p className="text-[15px] leading-relaxed text-fg/85">
                {post.excerpt}{" "}
                {post.body.length > post.excerpt.length - 1 && post.excerpt.endsWith("…") && (
                  <Link href={`/posts/${post.id}`} className="font-medium text-brand hover:underline">
                    Číst dál
                  </Link>
                )}
              </p>
            )}
          </div>
        )}
      </div>

      <div className="mt-2 flex items-center gap-1 border-t border-border/70 px-3 py-2">
        <LikeButton postId={post.id} liked={post.likedByViewer} count={post.likeCount} disabled={post.locked} />
        <Link
          href={`/posts/${post.id}#comments`}
          className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-muted-fg transition-colors hover:bg-muted hover:text-fg"
        >
          <MessageCircle className="size-[18px]" />
          <span className="tabular-nums">{post.commentCount}</span>
          <span className="sr-only">komentářů</span>
        </Link>
      </div>
    </article>
  );
}
