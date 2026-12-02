import { and, asc, desc, eq, gt, isNull, or, sql, type SQL } from "drizzle-orm";
import { db } from "./db";
import { claims, offerDismissals, offers, partners, type ClaimStatus, type OfferDifficulty } from "./db/schema";
import { qc } from "./db/sql";

export type OfferCard = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  category: string;
  reward: number;
  serviceBonus: number;
  serviceBonusNote: string;
  hasReferralCode: boolean;
  allowCommunityCodes: boolean;
  timeMinutes: number;
  difficulty: OfferDifficulty;
  confirmDays: number;
  endsAt: Date | null;
  isFeatured: boolean;
  isActive: boolean;
  requiresProof: boolean;
  createdAt: Date;
  completions: number;
  partner: { id: string; name: string; color: string; logoUrl: string | null };
  claimStatus: ClaimStatus | null;
};

export type OfferSort = "recommended" | "reward" | "fastest" | "newest";

export function activeOfferWhere() {
  return and(eq(offers.isActive, true), or(isNull(offers.endsAt), gt(offers.endsAt, new Date())));
}

export async function getOffers(opts: {
  userId?: string | null;
  category?: string;
  q?: string;
  sort?: OfferSort;
  onlyAvailable?: boolean; // hide offers the user already started/finished
  excludeDismissed?: boolean; // hide offers the user marked "not interested"
  featured?: boolean;
  includeInactive?: boolean;
  limit?: number;
}): Promise<OfferCard[]> {
  const where: (SQL | undefined)[] = [];
  if (!opts.includeInactive) where.push(activeOfferWhere());
  if (opts.category) where.push(eq(offers.category, opts.category));
  if (opts.featured) where.push(eq(offers.isFeatured, true));
  if (opts.q) {
    const term = `%${opts.q.toLowerCase()}%`;
    where.push(
      sql`(lower(${offers.title}) like ${term} or lower(${offers.summary}) like ${term} or lower(${partners.name}) like ${term})`,
    );
  }

  const userId = opts.userId ?? null;
  const claimStatus = userId
    ? sql<ClaimStatus | null>`(select ${qc(claims.status)} from ${claims} where ${qc(claims.offerId)} = ${qc(offers.id)} and ${qc(claims.userId)} = ${userId})`
    : sql<ClaimStatus | null>`null`;
  if (userId && opts.onlyAvailable) {
    where.push(
      sql`not exists (select 1 from ${claims} where ${qc(claims.offerId)} = ${qc(offers.id)} and ${qc(claims.userId)} = ${userId})`,
    );
  }

  if (userId && opts.excludeDismissed) {
    where.push(
      sql`not exists (select 1 from ${offerDismissals} where ${qc(offerDismissals.offerId)} = ${qc(offers.id)} and ${qc(offerDismissals.userId)} = ${userId})`,
    );
  }

  const order =
    opts.sort === "reward"
      ? [desc(sql`${offers.reward} + ${offers.serviceBonus}`)]
      : opts.sort === "fastest"
        ? [asc(offers.timeMinutes), desc(offers.reward)]
        : opts.sort === "newest"
          ? [desc(offers.createdAt)]
          : [desc(offers.isFeatured), desc(sql`${offers.reward} + ${offers.serviceBonus}`)];

  const rows = await db
    .select({
      offer: offers,
      partner: { id: partners.id, name: partners.name, color: partners.color, logoUrl: partners.logoUrl },
      completions: sql<number>`(select count(*) from ${claims} where ${qc(claims.offerId)} = ${qc(offers.id)} and ${qc(claims.status)} = 'approved')`.mapWith(
        Number,
      ),
      claimStatus,
    })
    .from(offers)
    .innerJoin(partners, eq(partners.id, offers.partnerId))
    .where(and(...where))
    .orderBy(...order)
    .limit(opts.limit ?? 100);

  return rows.map(({ offer: o, partner, completions, claimStatus }) => ({
    id: o.id,
    slug: o.slug,
    title: o.title,
    summary: o.summary,
    category: o.category,
    reward: o.reward,
    serviceBonus: o.serviceBonus,
    serviceBonusNote: o.serviceBonusNote,
    hasReferralCode: !!o.referralCode,
    allowCommunityCodes: o.allowCommunityCodes,
    timeMinutes: o.timeMinutes,
    difficulty: o.difficulty,
    confirmDays: o.confirmDays,
    endsAt: o.endsAt,
    isFeatured: o.isFeatured,
    isActive: o.isActive,
    requiresProof: o.requiresProof,
    createdAt: o.createdAt,
    completions,
    partner,
    claimStatus: claimStatus ?? null,
  }));
}

export async function getOfferBySlug(slug: string) {
  return (
    (await db.query.offers.findFirst({
      where: eq(offers.slug, slug),
      with: { partner: true },
    })) ?? null
  );
}

export async function getUserClaim(userId: string, offerId: string) {
  return (
    (await db.query.claims.findFirst({
      where: and(eq(claims.userId, userId), eq(claims.offerId, offerId)),
    })) ?? null
  );
}

export async function getUserClaims(userId: string) {
  return db.query.claims.findMany({
    where: eq(claims.userId, userId),
    with: { offer: { with: { partner: true } } },
    orderBy: desc(claims.startedAt),
  });
}

/** Total bonus (from the services plus ours) the user can still get from offers they haven't started. */
export async function getAvailableTotal(userId?: string | null) {
  const where: (SQL | undefined)[] = [activeOfferWhere()];
  if (userId) {
    where.push(
      sql`not exists (select 1 from ${claims} where ${qc(claims.offerId)} = ${qc(offers.id)} and ${qc(claims.userId)} = ${userId})`,
    );
  }
  const [row] = await db
    .select({
      sum: sql<number>`coalesce(sum(${offers.reward} + ${offers.serviceBonus}), 0)`.mapWith(Number),
      count: sql<number>`count(*)`.mapWith(Number),
    })
    .from(offers)
    .where(and(...where));
  return { sum: row?.sum ?? 0, count: row?.count ?? 0 };
}
