/**
 * Operator functions shared by the admin UI (server actions), the CLI and the
 * MCP server. Nothing here reads cookies or request state, so it runs anywhere.
 */
import { and, desc, eq, like, ne, or, sql } from "drizzle-orm";
import { z } from "zod";
import { isValidAccount, normalizeAccount } from "./bank-account";
import { CATEGORIES } from "./constants";
import { db } from "./db";
import { claims, notifications, offers, partners, payouts, transactions, users, type ClaimStatus, type PayoutStatus } from "./db/schema";
import { qc } from "./db/sql";
import { hashPassword } from "./password";
import { slugify } from "./utils";
import { activeOfferWhere } from "./offers";
import { getBalances, getWalletSummary } from "./wallet";

export type Result<T = unknown> = { ok: true; data?: T; message?: string } | { ok: false; error: string; fieldErrors?: Record<string, string[] | undefined> };

const categoryIds = CATEGORIES.map((c) => c.id) as [string, ...string[]];

function fail(error: z.ZodError): Result<never> {
  const flat = z.flattenError(error);
  const first = Object.entries(flat.fieldErrors)[0];
  return {
    ok: false,
    error: first ? `${first[0]}: ${(first[1] as string[])[0]}` : (flat.formErrors[0] ?? "Neplatná data"),
    fieldErrors: flat.fieldErrors as Record<string, string[] | undefined>,
  };
}

/* ------------------------------------------------------------------ */
/* Partners                                                             */
/* ------------------------------------------------------------------ */

export const partnerInput = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Zadej název").max(60),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Neplatná barva").default("#10b981"),
  logoUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .transform((v) => (v ? v : null)),
  website: z
    .string()
    .trim()
    .max(300)
    .optional()
    .refine((v) => !v || /^https?:\/\//.test(v), "Zadej adresu začínající https://")
    .transform((v) => (v ? v : null)),
  description: z.string().trim().max(1000).default(""),
});

export async function savePartner(input: unknown): Promise<Result<{ id: string }>> {
  const parsed = partnerInput.safeParse(input);
  if (!parsed.success) return fail(parsed.error);
  const { id, ...values } = parsed.data;
  if (id) {
    const [row] = await db.update(partners).set(values).where(eq(partners.id, id)).returning({ id: partners.id });
    if (!row) return { ok: false, error: "Partner nenalezen" };
    return { ok: true, data: row, message: "Partner uložen" };
  }
  const [row] = await db.insert(partners).values(values).returning({ id: partners.id });
  return { ok: true, data: row!, message: "Partner přidán" };
}

export async function deletePartner(partnerId: string): Promise<Result> {
  const used = await db.$count(offers, eq(offers.partnerId, partnerId));
  if (used > 0) return { ok: false, error: "Partner má nabídky — nejdřív je smaž nebo přesuň." };
  const deleted = await db.delete(partners).where(eq(partners.id, partnerId)).returning({ id: partners.id });
  if (!deleted.length) return { ok: false, error: "Partner nenalezen" };
  return { ok: true, message: "Partner smazán" };
}

export async function listPartners() {
  return db
    .select({ partner: partners, offerCount: sql<number>`count(${offers.id})`.mapWith(Number) })
    .from(partners)
    .leftJoin(offers, eq(offers.partnerId, partners.id))
    .groupBy(partners.id)
    .orderBy(partners.name);
}

/* ------------------------------------------------------------------ */
/* Offers                                                               */
/* ------------------------------------------------------------------ */

const flag = z
  .union([z.boolean(), z.string()])
  .optional()
  .transform((v) => v === true || v === "on" || v === "true" || v === "1");

export const offerInput = z.object({
  id: z.string().optional(),
  partnerId: z.string().min(1, "Vyber partnera"),
  title: z.string().trim().min(5, "Zadej název nabídky").max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .max(80)
    .default("")
    .refine((v) => v === "" || /^[a-z0-9-]+$/.test(v), "Jen malá písmena, čísla a pomlčky"),
  category: z.enum(categoryIds, { error: "Vyber kategorii" }),
  reward: z.coerce.number({ error: "Zadej bonus od nás (0 = žádný)" }).min(0, "Nesmí být záporný").max(100000),
  serviceBonus: z.coerce.number().min(0, "Nesmí být záporný").max(100000).default(0),
  serviceBonusNote: z.string().trim().max(120).default(""),
  referralCode: z
    .string()
    .trim()
    .max(60)
    .default("")
    .refine((v) => v === "" || /^[A-Za-z0-9_.\-]{2,60}$/.test(v), "Kód smí obsahovat jen písmena, čísla, tečku, pomlčku a podtržítko"),
  allowCommunityCodes: flag,
  summary: z.string().trim().min(10, "Napiš krátký popis").max(200),
  description: z.string().trim().max(5000).default(""),
  steps: z.union([z.string().max(4000), z.array(z.string())]).default(""),
  terms: z.string().trim().max(5000).default(""),
  url: z
    .string()
    .trim()
    .refine((v) => /^https?:\/\//.test(v), "Zadej adresu začínající https://"),
  timeMinutes: z.coerce.number().int().min(1).max(10000).default(10),
  difficulty: z.enum(["easy", "medium", "hard"]).default("easy"),
  confirmDays: z.coerce.number().int().min(0).max(365).default(30),
  requiresProof: flag,
  isActive: flag,
  isFeatured: flag,
  endsAt: z.string().optional(),
});

export async function saveOffer(input: unknown): Promise<Result<{ id: string; slug: string }>> {
  const parsed = offerInput.safeParse(input);
  if (!parsed.success) return fail(parsed.error);
  const d = parsed.data;
  const partner = await db.query.partners.findFirst({ where: eq(partners.id, d.partnerId) });
  if (!partner) return { ok: false, error: "Partner neexistuje", fieldErrors: { partnerId: ["Partner neexistuje"] } };

  const slug = d.slug || slugify(d.title);
  const clash = await db.query.offers.findFirst({
    where: d.id ? and(eq(offers.slug, slug), ne(offers.id, d.id)) : eq(offers.slug, slug),
  });
  if (clash) return { ok: false, error: "Tahle adresa už existuje", fieldErrors: { slug: ["Tahle adresa už existuje"] } };

  let endsAt: Date | null = null;
  if (d.endsAt) {
    endsAt = new Date(d.endsAt);
    if (Number.isNaN(endsAt.getTime())) return { ok: false, error: "Neplatné datum", fieldErrors: { endsAt: ["Neplatné datum"] } };
  }
  const steps = (Array.isArray(d.steps) ? d.steps : d.steps.split("\n"))
    .map((s) => s.replace(/^\s*(\d+[.)]|[-•*])\s*/, "").trim())
    .filter(Boolean)
    .slice(0, 12);

  const values = {
    partnerId: d.partnerId,
    title: d.title,
    slug,
    category: d.category,
    reward: Math.round(d.reward * 100),
    serviceBonus: Math.round(d.serviceBonus * 100),
    serviceBonusNote: d.serviceBonusNote,
    referralCode: d.referralCode || null,
    allowCommunityCodes: d.allowCommunityCodes,
    summary: d.summary,
    description: d.description,
    steps,
    terms: d.terms,
    url: d.url,
    timeMinutes: d.timeMinutes,
    difficulty: d.difficulty,
    confirmDays: d.confirmDays,
    requiresProof: d.requiresProof,
    isActive: d.isActive,
    isFeatured: d.isFeatured,
    endsAt,
  };
  if (d.id) {
    const [row] = await db.update(offers).set(values).where(eq(offers.id, d.id)).returning({ id: offers.id, slug: offers.slug });
    if (!row) return { ok: false, error: "Nabídka nenalezena" };
    return { ok: true, data: row, message: "Nabídka uložena" };
  }
  const [row] = await db.insert(offers).values(values).returning({ id: offers.id, slug: offers.slug });
  if (values.isActive) await announceOffer(row!.slug, values.title, values.reward + values.serviceBonus);
  return { ok: true, data: row!, message: "Nabídka vytvořena" };
}

export async function setOfferActive(offerId: string, active: boolean): Promise<Result> {
  const rows = await db.update(offers).set({ isActive: active }).where(eq(offers.id, offerId)).returning({ id: offers.id });
  if (!rows.length) return { ok: false, error: "Nabídka nenalezena" };
  return { ok: true, message: active ? "Nabídka zveřejněna" : "Nabídka skryta" };
}

export async function deleteOffer(offerId: string): Promise<Result> {
  const approved = await db.$count(claims, and(eq(claims.offerId, offerId), eq(claims.status, "approved")));
  if (approved > 0) return { ok: false, error: "Nabídka má vyplacené odměny — místo smazání ji deaktivuj." };
  const rows = await db.delete(offers).where(eq(offers.id, offerId)).returning({ id: offers.id });
  if (!rows.length) return { ok: false, error: "Nabídka nenalezena" };
  return { ok: true, message: "Nabídka smazána" };
}

/** Accepts an offer id or slug. */
export async function findOffer(ref: string) {
  return (
    (await db.query.offers.findFirst({
      where: or(eq(offers.id, ref), eq(offers.slug, ref)),
      with: { partner: true },
    })) ?? null
  );
}

/* ------------------------------------------------------------------ */
/* Users & balances                                                     */
/* ------------------------------------------------------------------ */

/** Accepts a user id or e-mail. */
export async function findUser(ref: string) {
  return (
    (await db.query.users.findFirst({
      where: or(eq(users.id, ref), eq(users.email, ref.trim().toLowerCase())),
    })) ?? null
  );
}

export async function listUsers(opts: { q?: string; limit?: number } = {}) {
  const term = `%${(opts.q ?? "").toLowerCase()}%`;
  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      referralCode: users.referralCode,
      createdAt: users.createdAt,
      approvedClaims: sql<number>`(select count(*) from ${claims} where ${qc(claims.userId)} = ${qc(users.id)} and ${qc(claims.status)} = 'approved')`.mapWith(
        Number,
      ),
      invited: sql<number>`(select count(*) from "users" as "r" where "r"."referred_by_id" = ${qc(users.id)})`.mapWith(Number),
    })
    .from(users)
    .where(opts.q ? or(like(sql`lower(${users.name})`, term), like(sql`lower(${users.email})`, term)) : undefined)
    .orderBy(desc(users.createdAt))
    .limit(opts.limit ?? 100);
  const balances = await getBalances(rows.map((r) => r.id));
  return rows.map((r) => ({ ...r, balance: balances.get(r.id) ?? 0 }));
}

export async function userDetail(ref: string) {
  const user = await findUser(ref);
  if (!user) return null;
  const [wallet, claimRows, payoutRows] = await Promise.all([
    getWalletSummary(user.id),
    db.query.claims.findMany({
      where: eq(claims.userId, user.id),
      with: { offer: { columns: { slug: true, title: true } } },
      orderBy: desc(claims.startedAt),
    }),
    db.query.payouts.findMany({ where: eq(payouts.userId, user.id), orderBy: desc(payouts.createdAt) }),
  ]);
  const { passwordHash: _omit, ...safe } = user;
  void _omit;
  return { user: safe, wallet, claims: claimRows, payouts: payoutRows };
}

export const userCreateInput = z.object({
  email: z.email("Zadej platný e-mail").trim().toLowerCase(),
  name: z.string().trim().min(2).max(60),
  password: z.string().min(8, "Heslo musí mít aspoň 8 znaků"),
  role: z.enum(["user", "admin"]).default("user"),
});

export async function createUser(input: unknown, referralCode: string): Promise<Result<{ id: string }>> {
  const parsed = userCreateInput.safeParse(input);
  if (!parsed.success) return fail(parsed.error);
  if (await findUser(parsed.data.email)) return { ok: false, error: "Účet s tímto e-mailem už existuje" };
  const [row] = await db
    .insert(users)
    .values({
      email: parsed.data.email,
      name: parsed.data.name,
      role: parsed.data.role,
      passwordHash: await hashPassword(parsed.data.password),
      referralCode,
    })
    .returning({ id: users.id });
  return { ok: true, data: row!, message: `Účet ${parsed.data.email} vytvořen` };
}

export async function setUserRole(userId: string, role: "user" | "admin"): Promise<Result> {
  const rows = await db.update(users).set({ role }).where(eq(users.id, userId)).returning({ id: users.id });
  if (!rows.length) return { ok: false, error: "Uživatel nenalezen" };
  return { ok: true, message: `Role změněna na ${role}` };
}

export const adjustInput = z.object({
  userId: z.string().min(1),
  amount: z.coerce
    .number({ error: "Zadej částku" })
    .refine((n) => n !== 0 && Math.abs(n) <= 100000, "Zadej nenulovou částku do 100 000 Kč"),
  description: z.string().trim().min(3, "Napiš důvod").max(200),
});

export async function adjustBalance(input: unknown): Promise<Result> {
  const parsed = adjustInput.safeParse(input);
  if (!parsed.success) return fail(parsed.error);
  const user = await db.query.users.findFirst({ where: eq(users.id, parsed.data.userId) });
  if (!user) return { ok: false, error: "Uživatel nenalezen" };
  await db.insert(transactions).values({
    userId: user.id,
    type: "adjustment",
    amount: Math.round(parsed.data.amount * 100),
    description: parsed.data.description,
  });
  return { ok: true, message: "Zůstatek upraven" };
}

/* ------------------------------------------------------------------ */
/* Claims, payouts, stats                                               */
/* ------------------------------------------------------------------ */

export async function listClaims(opts: { status?: ClaimStatus; userId?: string; offerId?: string; limit?: number } = {}) {
  return db.query.claims.findMany({
    where: and(
      opts.status ? eq(claims.status, opts.status) : undefined,
      opts.userId ? eq(claims.userId, opts.userId) : undefined,
      opts.offerId ? eq(claims.offerId, opts.offerId) : undefined,
    ),
    orderBy: opts.status === "submitted" ? sql`${claims.submittedAt} asc` : desc(claims.startedAt),
    limit: opts.limit ?? 50,
    with: {
      user: { columns: { id: true, name: true, email: true } },
      offer: { columns: { id: true, slug: true, title: true } },
    },
  });
}

/** Accepts a claim id or its click id. */
export async function findClaim(ref: string) {
  return (await db.query.claims.findFirst({ where: or(eq(claims.id, ref), eq(claims.clickId, ref)) })) ?? null;
}

export async function listPayouts(opts: { status?: PayoutStatus; limit?: number } = {}) {
  return db.query.payouts.findMany({
    where: opts.status ? eq(payouts.status, opts.status) : undefined,
    orderBy: opts.status === "requested" ? sql`${payouts.createdAt} asc` : desc(payouts.createdAt),
    limit: opts.limit ?? 50,
    with: { user: { columns: { id: true, name: true, email: true } } },
  });
}

export async function stats() {
  const sum = (col: typeof claims.reward | typeof payouts.amount) => sql<number>`coalesce(sum(${col}), 0)`.mapWith(Number);
  const [userCount, activeOffers, [pending], [requested], [liability], [rewards]] = await Promise.all([
    db.$count(users),
    db.$count(offers, activeOfferWhere()),
    db.select({ n: sql<number>`count(*)`.mapWith(Number), sum: sum(claims.reward) }).from(claims).where(eq(claims.status, "submitted")),
    db.select({ n: sql<number>`count(*)`.mapWith(Number), sum: sum(payouts.amount) }).from(payouts).where(eq(payouts.status, "requested")),
    db.select({ sum: sql<number>`coalesce(sum(${transactions.amount}), 0)`.mapWith(Number) }).from(transactions),
    db
      .select({ sum: sql<number>`coalesce(sum(${transactions.amount}), 0)`.mapWith(Number) })
      .from(transactions)
      .where(eq(transactions.type, "reward")),
  ]);
  return {
    users: userCount,
    activeOffers,
    claimsToReview: { count: pending?.n ?? 0, reward: pending?.sum ?? 0 },
    payoutsToSend: { count: requested?.n ?? 0, amount: requested?.sum ?? 0 },
    walletBalancesTotal: liability?.sum ?? 0,
    rewardsPaidTotal: rewards?.sum ?? 0,
  };
}

export async function listNotifications(userId: string, limit = 30) {
  return db.query.notifications.findMany({
    where: eq(notifications.userId, userId),
    orderBy: desc(notifications.createdAt),
    limit,
  });
}

export function validAccount(input: string) {
  return isValidAccount(input) ? normalizeAccount(input) : null;
}

/** "Nová výzva pro tebe": tells every user about a newly published offer. */
async function announceOffer(slug: string, title: string, reward: number) {
  const ids = await db.select({ id: users.id }).from(users);
  const czk = new Intl.NumberFormat("cs-CZ", { style: "currency", currency: "CZK", maximumFractionDigits: 0 }).format(reward / 100);
  for (let i = 0; i < ids.length; i += 200) {
    await db.insert(notifications).values(
      ids.slice(i, i + 200).map((u) => ({
        userId: u.id,
        type: "new_offer" as const,
        title: `Nová výzva pro tebe: ${title}`,
        body: `Bonus až ${czk} za registraci přes doporučení.`,
        href: `/nabidky/${slug}`,
      })),
    );
  }
}
