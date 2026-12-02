/**
 * Community referral codes: users who already use a service share their own
 * referral code/link; newcomers get one in fair rotation (the code that was
 * handed out least often goes next), so the service's referral bonus is
 * spread across the community.
 */
import { and, asc, desc, eq, ne, notInArray, sql } from "drizzle-orm";
import { db } from "./db";
import { notifications, offers, programSuggestions, referralCodeReports, referralCodes, referralCodeUses } from "./db/schema";
import { qc } from "./db/sql";

/** Codes are hidden after this many "doesn't work" reports. */
const HIDE_AFTER_REPORTS = 3;

export type CommunityCode = { id: string; code: string | null; url: string | null };

export function normalizeCode(raw: string) {
  return raw.trim().replace(/\s+/g, "").slice(0, 60);
}

export function validCode(code: string) {
  return /^[A-Za-z0-9_.\-]{2,60}$/.test(code);
}

export function validUrl(url: string) {
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

export async function getAssignedCode(offerId: string, userId: string): Promise<CommunityCode | null> {
  const [row] = await db
    .select({ id: referralCodes.id, code: referralCodes.code, url: referralCodes.url, status: referralCodes.status })
    .from(referralCodeUses)
    .innerJoin(referralCodes, eq(referralCodes.id, referralCodeUses.codeId))
    .where(and(eq(referralCodeUses.offerId, offerId), eq(referralCodeUses.userId, userId), eq(referralCodeUses.reported, false)))
    .limit(1);
  return row && row.status === "active" ? { id: row.id, code: row.code, url: row.url } : null;
}

/** Picks the active code (not the user's own, not one they reported) that was handed out least often. */
async function pickCode(offerId: string, userId: string, exclude: string[] = []) {
  const uses = sql<number>`(select count(*) from ${referralCodeUses} where ${qc(referralCodeUses.codeId)} = ${qc(referralCodes.id)})`;
  const [row] = await db
    .select({ id: referralCodes.id, code: referralCodes.code, url: referralCodes.url, ownerId: referralCodes.userId })
    .from(referralCodes)
    .where(
      and(
        eq(referralCodes.offerId, offerId),
        eq(referralCodes.status, "active"),
        ne(referralCodes.userId, userId),
        sql`not exists (select 1 from ${referralCodeReports} where ${qc(referralCodeReports.codeId)} = ${qc(referralCodes.id)} and ${qc(referralCodeReports.userId)} = ${userId})`,
        exclude.length ? notInArray(referralCodes.id, exclude) : undefined,
      ),
    )
    .orderBy(asc(uses), asc(referralCodes.createdAt))
    .limit(1);
  return row ?? null;
}

async function notifyOwner(ownerId: string, offerId: string) {
  const offer = await db.query.offers.findFirst({ where: eq(offers.id, offerId), columns: { title: true, slug: true } });
  await db.insert(notifications).values({
    userId: ownerId,
    type: "code_used",
    title: `Tvůj doporučovací kód dostal nový zájemce`,
    body: offer ? `${offer.title}. Až se zaregistruje, bonus za doporučení ti pošle přímo služba.` : null,
    href: "/moje-kody",
  });
}

/** Returns the user's code for this program, assigning one in rotation the first time. */
export async function assignCode(offerId: string, userId: string): Promise<CommunityCode | null> {
  const existing = await getAssignedCode(offerId, userId);
  if (existing) return existing;
  // a previously assigned code may have been hidden since; drop that assignment
  await db.delete(referralCodeUses).where(and(eq(referralCodeUses.offerId, offerId), eq(referralCodeUses.userId, userId)));
  const pick = await pickCode(offerId, userId);
  if (!pick) return null;
  await db.insert(referralCodeUses).values({ offerId, userId, codeId: pick.id }).onConflictDoNothing();
  await notifyOwner(pick.ownerId, offerId);
  return { id: pick.id, code: pick.code, url: pick.url };
}

/**
 * "Kód nefunguje": records the report (once per person and code), hides the
 * code after HIDE_AFTER_REPORTS different people reported it, and hands out
 * the next code the user hasn't reported yet.
 */
export async function reportCode(offerId: string, userId: string): Promise<CommunityCode | null> {
  const current = await getAssignedCode(offerId, userId);
  if (!current) return assignCode(offerId, userId);
  const fresh = await db.insert(referralCodeReports).values({ codeId: current.id, userId }).onConflictDoNothing().returning();
  if (fresh.length) {
    const [updated] = await db
      .update(referralCodes)
      .set({ reports: sql`${referralCodes.reports} + 1` })
      .where(eq(referralCodes.id, current.id))
      .returning({ reports: referralCodes.reports });
    if ((updated?.reports ?? 0) >= HIDE_AFTER_REPORTS) {
      await db.update(referralCodes).set({ status: "hidden" }).where(eq(referralCodes.id, current.id));
    }
  }
  const next = await pickCode(offerId, userId, [current.id]);
  if (!next) {
    await db.update(referralCodeUses).set({ reported: true }).where(and(eq(referralCodeUses.offerId, offerId), eq(referralCodeUses.userId, userId)));
    return null;
  }
  await db
    .update(referralCodeUses)
    .set({ codeId: next.id, reported: false, createdAt: new Date() })
    .where(and(eq(referralCodeUses.offerId, offerId), eq(referralCodeUses.userId, userId)));
  await notifyOwner(next.ownerId, offerId);
  return { id: next.id, code: next.code, url: next.url };
}

export async function saveUserCode(userId: string, offerId: string, input: { code?: string; url?: string }) {
  const offer = await db.query.offers.findFirst({ where: eq(offers.id, offerId) });
  if (!offer) return { ok: false as const, error: "Program neexistuje" };
  if (!offer.allowCommunityCodes) return { ok: false as const, error: "U tohoto programu se kódy od komunity nesdílejí" };
  const code = input.code ? normalizeCode(input.code) : "";
  const url = input.url?.trim() ?? "";
  if (!code && !url) return { ok: false as const, error: "Zadej kód nebo odkaz" };
  if (code && !validCode(code)) return { ok: false as const, error: "Kód smí obsahovat jen písmena, čísla, tečku, pomlčku a podtržítko" };
  if (url && !validUrl(url)) return { ok: false as const, error: "Odkaz musí začínat https://" };
  const [row] = await db
    .insert(referralCodes)
    .values({ offerId, userId, code: code || null, url: url || null })
    .onConflictDoUpdate({
      target: [referralCodes.userId, referralCodes.offerId],
      set: { code: code || null, url: url || null, status: "active", reports: 0 },
    })
    .returning({ id: referralCodes.id });
  // a changed code starts with a clean slate
  if (row) await db.delete(referralCodeReports).where(eq(referralCodeReports.codeId, row.id));
  return { ok: true as const };
}

export async function removeUserCode(userId: string, codeId: string) {
  await db.delete(referralCodes).where(and(eq(referralCodes.id, codeId), eq(referralCodes.userId, userId)));
}

export async function getUserCodes(userId: string) {
  return db
    .select({
      id: referralCodes.id,
      code: referralCodes.code,
      url: referralCodes.url,
      status: referralCodes.status,
      reports: referralCodes.reports,
      createdAt: referralCodes.createdAt,
      offerId: offers.id,
      offerSlug: offers.slug,
      offerTitle: offers.title,
      serviceBonus: offers.serviceBonus,
      uses: sql<number>`(select count(*) from ${referralCodeUses} where ${qc(referralCodeUses.codeId)} = ${qc(referralCodes.id)})`.mapWith(Number),
    })
    .from(referralCodes)
    .innerJoin(offers, eq(offers.id, referralCodes.offerId))
    .where(eq(referralCodes.userId, userId))
    .orderBy(desc(referralCodes.createdAt));
}

export async function countActiveCodes(offerId: string) {
  return db.$count(referralCodes, and(eq(referralCodes.offerId, offerId), eq(referralCodes.status, "active")));
}

/** Codes of all users, for moderation. */
export async function listCodes(opts: { status?: "active" | "hidden"; limit?: number } = {}) {
  return db.query.referralCodes.findMany({
    where: opts.status ? eq(referralCodes.status, opts.status) : undefined,
    orderBy: [desc(referralCodes.reports), desc(referralCodes.createdAt)],
    limit: opts.limit ?? 200,
    with: { offer: { columns: { slug: true, title: true } }, user: { columns: { name: true, email: true } } },
  });
}

export async function setCodeStatus(codeId: string, status: "active" | "hidden") {
  const rows = await db
    .update(referralCodes)
    .set(status === "active" ? { status, reports: 0 } : { status })
    .where(eq(referralCodes.id, codeId))
    .returning({ id: referralCodes.id });
  if (rows.length && status === "active") await db.delete(referralCodeReports).where(eq(referralCodeReports.codeId, codeId));
  return rows.length > 0;
}

export async function suggestProgram(userId: string | null, input: { name: string; url?: string; bonus?: string }) {
  const name = input.name.trim().slice(0, 80);
  if (name.length < 2) return { ok: false as const, error: "Napiš název služby" };
  const url = input.url?.trim() ?? "";
  if (url && !validUrl(url)) return { ok: false as const, error: "Odkaz musí začínat https://" };
  await db.insert(programSuggestions).values({ userId, name, url: url || null, bonus: (input.bonus ?? "").trim().slice(0, 200) });
  return { ok: true as const };
}

export async function listSuggestions(status?: "new" | "added" | "declined") {
  return db.query.programSuggestions.findMany({
    where: status ? eq(programSuggestions.status, status) : undefined,
    orderBy: desc(programSuggestions.createdAt),
    limit: 200,
  });
}

export async function setSuggestionStatus(id: string, status: "new" | "added" | "declined") {
  await db.update(programSuggestions).set({ status }).where(eq(programSuggestions.id, id));
}
