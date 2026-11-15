import "server-only";
import { qc } from "./db/sql";
import { and, desc, eq, isNotNull, isNull, like, or, sql, type SQL } from "drizzle-orm";
import { db } from "./db";
import { memberships, payments, tiers, users } from "./db/schema";

export type MemberFilter = "all" | "paid" | "free" | "canceling";

export async function getMembers(creatorId: string, opts: { filter?: MemberFilter; q?: string } = {}) {
  const where: (SQL | undefined)[] = [eq(memberships.creatorId, creatorId)];
  if (opts.filter === "paid") where.push(isNotNull(memberships.tierId));
  if (opts.filter === "free") where.push(isNull(memberships.tierId));
  if (opts.filter === "canceling") where.push(eq(memberships.cancelAtPeriodEnd, true));
  if (opts.q) {
    const term = `%${opts.q.toLowerCase()}%`;
    where.push(or(like(sql`lower(${users.name})`, term), like(sql`lower(${users.email})`, term)));
  }
  return db
    .select({
      id: memberships.id,
      userId: users.id,
      name: users.name,
      email: users.email,
      avatarUrl: users.avatarUrl,
      tierName: tiers.name,
      tierPrice: tiers.price,
      status: memberships.status,
      cancelAtPeriodEnd: memberships.cancelAtPeriodEnd,
      currentPeriodEnd: memberships.currentPeriodEnd,
      createdAt: memberships.createdAt,
      lifetime: sql<number>`(select coalesce(sum(${qc(payments.amount)}), 0) from ${payments} where ${qc(payments.membershipId)} = ${qc(memberships.id)} and ${qc(payments.status)} = 'succeeded')`.mapWith(
        Number,
      ),
    })
    .from(memberships)
    .innerJoin(users, eq(users.id, memberships.userId))
    .leftJoin(tiers, eq(tiers.id, memberships.tierId))
    .where(and(...where))
    .orderBy(desc(memberships.createdAt))
    .limit(500);
}
