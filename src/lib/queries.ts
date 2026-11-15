import "server-only";
import { qc } from "./db/sql";
import { and, asc, desc, eq, inArray, lte, ne, notInArray, sql, type SQL } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import { cache } from "react";
import { canAccessPost, type ViewerMembership } from "./access";
import { db } from "./db";
import {
  comments,
  creators,
  memberships,
  postLikes,
  posts,
  tiers,
  type PostAccess,
  type PostType,
} from "./db/schema";

export type PostCard = {
  id: string;
  title: string;
  body: string;
  excerpt: string;
  type: PostType;
  images: string[];
  imageCount: number;
  videoUrl: string | null;
  access: PostAccess;
  isPinned: boolean;
  publishedAt: Date;
  creator: {
    id: string;
    userId: string;
    slug: string;
    name: string;
    avatarUrl: string | null;
    accentColor: string;
  };
  minTier: { id: string; name: string; price: number } | null;
  likeCount: number;
  commentCount: number;
  likedByViewer: boolean;
  locked: boolean;
};

const minTier = alias(tiers, "min_tier");

function excerptOf(body: string, len = 220) {
  const clean = body.replace(/\s+/g, " ").trim();
  return clean.length > len ? clean.slice(0, len).trimEnd() + "…" : clean;
}

/** Memberships of a viewer for the given creators, keyed by creatorId. */
export async function getViewerMemberships(viewerId: string | null | undefined, creatorIds: string[]) {
  const map = new Map<string, ViewerMembership>();
  if (!viewerId || creatorIds.length === 0) return map;
  const rows = await db
    .select({
      id: memberships.id,
      creatorId: memberships.creatorId,
      tierId: memberships.tierId,
      status: memberships.status,
      cancelAtPeriodEnd: memberships.cancelAtPeriodEnd,
      currentPeriodEnd: memberships.currentPeriodEnd,
      provider: memberships.provider,
      tierPrice: tiers.price,
      tierName: tiers.name,
    })
    .from(memberships)
    .leftJoin(tiers, eq(tiers.id, memberships.tierId))
    .where(and(eq(memberships.userId, viewerId), inArray(memberships.creatorId, creatorIds)));
  for (const { creatorId, ...m } of rows) map.set(creatorId, m);
  return map;
}

export async function getViewerMembership(viewerId: string | null | undefined, creatorId: string) {
  const map = await getViewerMemberships(viewerId, [creatorId]);
  return map.get(creatorId) ?? null;
}

type PostQuery = {
  viewerId?: string | null;
  creatorId?: string;
  creatorIds?: string[];
  postId?: string;
  includeScheduled?: boolean;
  pinnedFirst?: boolean;
  access?: PostAccess;
  excludePublic?: boolean;
  limit?: number;
  offset?: number;
};

export async function getPosts(q: PostQuery): Promise<PostCard[]> {
  const viewerId = q.viewerId ?? null;
  const where: SQL[] = [];
  if (q.creatorId) where.push(eq(posts.creatorId, q.creatorId));
  if (q.creatorIds) {
    if (q.creatorIds.length === 0) return [];
    where.push(inArray(posts.creatorId, q.creatorIds));
  }
  if (q.postId) where.push(eq(posts.id, q.postId));
  if (q.access) where.push(eq(posts.access, q.access));
  if (q.excludePublic) where.push(ne(posts.access, "public"));
  if (!q.includeScheduled) where.push(lte(posts.publishedAt, new Date()));

  const rows = await db
    .select({
      post: posts,
      creator: {
        id: creators.id,
        userId: creators.userId,
        slug: creators.slug,
        name: creators.name,
        avatarUrl: creators.avatarUrl,
        accentColor: creators.accentColor,
      },
      minTierId: minTier.id,
      minTierName: minTier.name,
      minTierPrice: minTier.price,
      likeCount: sql<number>`(select count(*) from ${postLikes} where ${qc(postLikes.postId)} = ${qc(posts.id)})`.mapWith(
        Number,
      ),
      commentCount: sql<number>`(select count(*) from ${comments} where ${qc(comments.postId)} = ${qc(posts.id)})`.mapWith(
        Number,
      ),
      likedByViewer: viewerId
        ? sql<number>`exists(select 1 from ${postLikes} where ${qc(postLikes.postId)} = ${qc(posts.id)} and ${qc(postLikes.userId)} = ${viewerId})`.mapWith(
            Boolean,
          )
        : sql<number>`0`.mapWith(Boolean),
    })
    .from(posts)
    .innerJoin(creators, eq(creators.id, posts.creatorId))
    .leftJoin(minTier, eq(minTier.id, posts.minTierId))
    .where(where.length ? and(...where) : undefined)
    .orderBy(...(q.pinnedFirst ? [desc(posts.isPinned)] : []), desc(posts.publishedAt))
    .limit(q.limit ?? 30)
    .offset(q.offset ?? 0);

  const creatorIds = [...new Set(rows.map((r) => r.creator.id))];
  const viewerMemberships = await getViewerMemberships(viewerId, creatorIds);

  return rows.map((r) => {
    const isOwner = !!viewerId && r.creator.userId === viewerId;
    const unlocked = canAccessPost({
      access: r.post.access,
      minTierPrice: r.minTierPrice,
      membership: viewerMemberships.get(r.creator.id),
      isOwner,
    });
    return {
      id: r.post.id,
      title: r.post.title,
      body: unlocked ? r.post.body : "",
      excerpt: unlocked ? excerptOf(r.post.body) : "",
      type: r.post.type,
      images: unlocked ? r.post.images : [],
      imageCount: r.post.images.length,
      videoUrl: unlocked ? r.post.videoUrl : null,
      access: r.post.access,
      isPinned: r.post.isPinned,
      publishedAt: r.post.publishedAt,
      creator: r.creator,
      minTier:
        r.minTierId && r.minTierName && r.minTierPrice != null
          ? { id: r.minTierId, name: r.minTierName, price: r.minTierPrice }
          : null,
      likeCount: r.likeCount,
      commentCount: r.commentCount,
      likedByViewer: r.likedByViewer,
      locked: !unlocked,
    };
  });
}

export const getCreatorBySlug = cache(async (slug: string) => {
  const creator = await db.query.creators.findFirst({
    where: eq(creators.slug, slug.toLowerCase()),
  });
  return creator ?? null;
});

export async function getCreatorTiers(creatorId: string, includeArchived = false) {
  const rows = await db
    .select({
      tier: tiers,
      memberCount: sql<number>`(select count(*) from ${memberships} where ${qc(memberships.tierId)} = ${qc(tiers.id)} and ${qc(memberships.status)} = 'active')`.mapWith(
        Number,
      ),
    })
    .from(tiers)
    .where(
      includeArchived
        ? eq(tiers.creatorId, creatorId)
        : and(eq(tiers.creatorId, creatorId), eq(tiers.isArchived, false)),
    )
    .orderBy(asc(tiers.price), asc(tiers.position));
  return rows.map((r) => ({ ...r.tier, memberCount: r.memberCount }));
}

export type TierWithCount = Awaited<ReturnType<typeof getCreatorTiers>>[number];

export async function getCreatorStats(creatorId: string) {
  const [row] = await db
    .select({
      members: sql<number>`count(*)`.mapWith(Number),
      paid: sql<number>`sum(case when ${memberships.tierId} is not null then 1 else 0 end)`.mapWith(Number),
    })
    .from(memberships)
    .where(and(eq(memberships.creatorId, creatorId), eq(memberships.status, "active")));
  const [postRow] = await db
    .select({ count: sql<number>`count(*)`.mapWith(Number) })
    .from(posts)
    .where(and(eq(posts.creatorId, creatorId), lte(posts.publishedAt, new Date())));
  return { members: row?.members ?? 0, paid: row?.paid ?? 0, posts: postRow?.count ?? 0 };
}

/** Creator ids the user is a member of (free or paid). */
export async function getMemberCreatorIds(userId: string) {
  const rows = await db
    .select({ creatorId: memberships.creatorId })
    .from(memberships)
    .where(and(eq(memberships.userId, userId), eq(memberships.status, "active")));
  return rows.map((r) => r.creatorId);
}

export type CreatorCard = {
  id: string;
  slug: string;
  name: string;
  headline: string;
  category: string;
  avatarUrl: string | null;
  coverUrl: string | null;
  accentColor: string;
  memberCount: number;
  postCount: number;
  minPrice: number | null;
};

export async function getCreatorCards(opts: {
  search?: string;
  category?: string;
  excludeIds?: string[];
  sort?: "popular" | "new";
  limit?: number;
}): Promise<CreatorCard[]> {
  const where: SQL[] = [eq(creators.isPublished, true)];
  if (opts.category) where.push(eq(creators.category, opts.category));
  if (opts.search) {
    const term = `%${opts.search.toLowerCase()}%`;
    where.push(
      sql`(lower(${creators.name}) like ${term} or lower(${creators.headline}) like ${term} or lower(${creators.slug}) like ${term})`,
    );
  }
  if (opts.excludeIds?.length) where.push(notInArray(creators.id, opts.excludeIds));

  const memberCount = sql<number>`(select count(*) from ${memberships} where ${qc(memberships.creatorId)} = ${qc(creators.id)} and ${qc(memberships.status)} = 'active')`.mapWith(
    Number,
  );

  const rows = await db
    .select({
      id: creators.id,
      slug: creators.slug,
      name: creators.name,
      headline: creators.headline,
      category: creators.category,
      avatarUrl: creators.avatarUrl,
      coverUrl: creators.coverUrl,
      accentColor: creators.accentColor,
      memberCount,
      postCount: sql<number>`(select count(*) from ${posts} where ${qc(posts.creatorId)} = ${qc(creators.id)})`.mapWith(
        Number,
      ),
      minPrice: sql<number | null>`(select min(${qc(tiers.price)}) from ${tiers} where ${qc(tiers.creatorId)} = ${qc(creators.id)} and ${qc(tiers.isArchived)} = 0)`,
    })
    .from(creators)
    .where(and(...where))
    .orderBy(opts.sort === "new" ? desc(creators.createdAt) : desc(memberCount))
    .limit(opts.limit ?? 24);
  return rows.map((r) => ({ ...r, minPrice: r.minPrice == null ? null : Number(r.minPrice) }));
}

