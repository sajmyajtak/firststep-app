"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { canAccessPost } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { comments, postLikes, posts, tiers } from "@/lib/db/schema";
import { notify } from "@/lib/notify";
import { getViewerMembership } from "@/lib/queries";
import type { FormState } from "./types";

async function loadAccessiblePost(postId: string, userId: string) {
  const post = await db.query.posts.findFirst({
    where: eq(posts.id, postId),
    with: { creator: true },
  });
  if (!post || post.publishedAt > new Date()) return null;
  const minTier = post.minTierId
    ? await db.query.tiers.findFirst({ where: eq(tiers.id, post.minTierId) })
    : null;
  const membership = await getViewerMembership(userId, post.creatorId);
  const ok = canAccessPost({
    access: post.access,
    minTierPrice: minTier?.price ?? null,
    membership,
    isOwner: post.creator.userId === userId,
  });
  return ok ? post : null;
}

export async function toggleLikeAction(postId: string) {
  const user = await getCurrentUser();
  if (!user) return { error: "auth" as const };
  const post = await loadAccessiblePost(postId, user.id);
  if (!post) return { error: "Nemáš přístup k tomuto příspěvku" };

  const existing = await db.query.postLikes.findFirst({
    where: and(eq(postLikes.postId, postId), eq(postLikes.userId, user.id)),
  });
  if (existing) {
    await db.delete(postLikes).where(and(eq(postLikes.postId, postId), eq(postLikes.userId, user.id)));
  } else {
    await db.insert(postLikes).values({ postId, userId: user.id });
    await notify(post.creator.userId, {
      type: "new_like",
      actorId: user.id,
      title: `${user.name} se líbí tvůj příspěvek`,
      body: post.title,
      href: `/posts/${post.id}`,
    });
  }
  const [{ count }] = (await db
    .select({ count: sql<number>`count(*)`.mapWith(Number) })
    .from(postLikes)
    .where(eq(postLikes.postId, postId))) as [{ count: number }];
  return { liked: !existing, count };
}

const commentSchema = z.object({
  postId: z.string().min(1),
  body: z.string().trim().min(1, "Komentář nesmí být prázdný").max(2000, "Maximálně 2000 znaků"),
});

export async function addCommentAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Pro komentování se přihlas" };
  const parsed = commentSchema.safeParse({ postId: formData.get("postId"), body: formData.get("body") });
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  const post = await loadAccessiblePost(parsed.data.postId, user.id);
  if (!post) return { error: "Komentovat můžou jen členové s přístupem" };

  await db.insert(comments).values({ postId: post.id, userId: user.id, body: parsed.data.body });
  await notify(post.creator.userId, {
    type: "new_comment",
    actorId: user.id,
    title: `${user.name} okomentoval(a) „${post.title}“`,
    body: parsed.data.body.slice(0, 140),
    href: `/posts/${post.id}#comments`,
  });
  revalidatePath(`/posts/${post.id}`);
  return { success: "ok", ts: Date.now() };
}

export async function deleteCommentAction(commentId: string) {
  const user = await getCurrentUser();
  if (!user) return { error: "auth" };
  const comment = await db.query.comments.findFirst({
    where: eq(comments.id, commentId),
    with: { post: { with: { creator: true } } },
  });
  if (!comment) return { ok: true };
  if (comment.userId !== user.id && comment.post.creator.userId !== user.id) {
    return { error: "Tento komentář nemůžeš smazat" };
  }
  await db.delete(comments).where(eq(comments.id, commentId));
  revalidatePath(`/posts/${comment.postId}`);
  return { ok: true };
}
