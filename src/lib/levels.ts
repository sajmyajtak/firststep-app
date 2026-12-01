import { and, eq, sql } from "drizzle-orm";
import { db } from "./db";
import { claims, transactions, users } from "./db/schema";

/** XP needed to reach each level (index = level - 1). */
const THRESHOLDS = [0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200];
const NAMES = [
  "Nováček",
  "Sběratel",
  "Šetřílek",
  "Lovec odměn",
  "Stratég",
  "Profík",
  "Finanční ninja",
  "Mistr odměn",
  "Legenda",
  "Hlavní šéf",
];

export type Level = {
  level: number;
  name: string;
  xp: number;
  /** XP at the start of the current level and of the next one (null at the top). */
  from: number;
  to: number | null;
  progress: number;
};

export function levelFromXp(xp: number): Level {
  let i = 0;
  while (i + 1 < THRESHOLDS.length && xp >= THRESHOLDS[i + 1]!) i++;
  const from = THRESHOLDS[i]!;
  const to = THRESHOLDS[i + 1] ?? null;
  return {
    level: i + 1,
    name: NAMES[i]!,
    xp,
    from,
    to,
    progress: to ? Math.min(1, (xp - from) / (to - from)) : 1,
  };
}

/**
 * XP: 100 per approved challenge, 50 per friend who completed their first
 * challenge, 10 per daily bonus, 30 for an activated wallet.
 */
export async function getLevel(userId: string): Promise<Level> {
  const [[c], [d], [r], u] = await Promise.all([
    db.select({ n: sql<number>`count(*)`.mapWith(Number) }).from(claims).where(and(eq(claims.userId, userId), eq(claims.status, "approved"))),
    db.select({ n: sql<number>`count(*)`.mapWith(Number) }).from(transactions).where(and(eq(transactions.userId, userId), eq(transactions.type, "daily"))),
    db
      .select({ n: sql<number>`count(*)`.mapWith(Number) })
      .from(users)
      .where(and(eq(users.referredById, userId), eq(users.referralBonusPaid, true))),
    db.query.users.findFirst({ where: eq(users.id, userId), columns: { walletActivatedAt: true } }),
  ]);
  const xp = (c?.n ?? 0) * 100 + (r?.n ?? 0) * 50 + (d?.n ?? 0) * 10 + (u?.walletActivatedAt ? 30 : 0);
  return levelFromXp(xp);
}
