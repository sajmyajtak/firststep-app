/**
 * Every FirstStep operation as one tool definition. Each tool is exposed both
 * as a CLI command (`firststep <name-with-dashes>`) and as an MCP tool
 * (`firststep mcp`), so an agent can drive the same engine the app uses.
 */
import { randomBytes } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import {
  adjustBalance,
  createUser,
  deleteOffer,
  deletePartner,
  findClaim,
  findOffer,
  findUser,
  listClaims,
  listNotifications,
  listPartners,
  listPayouts,
  listUsers,
  saveOffer,
  savePartner,
  setOfferActive,
  setUserRole,
  stats,
  userDetail,
  validAccount,
  type Result,
} from "../lib/admin";
import { assignCode, listCodes, listSuggestions, saveUserCode, setCodeStatus, setSuggestionStatus } from "../lib/referrals";
import { CATEGORIES, DAILY_BONUS_SCHEDULE, MIN_PAYOUT, REFERRAL_BONUS } from "../lib/constants";
import { client, db } from "../lib/db";
import { partners, payouts, users } from "../lib/db/schema";
import { readFile } from "node:fs/promises";
import { analyze, deleteStatement, demoStatementCsv, importStatement, SPEND_META } from "../lib/insights";
import { getLevel } from "../lib/levels";
import { getOffers, type OfferSort } from "../lib/offers";
import {
  activateWallet,
  approveClaim,
  claimDailyBonus,
  dailyState,
  getWalletSummary,
  markPayoutPaid,
  rejectClaim,
  rejectPayout,
  requestPayout,
} from "../lib/wallet";

export class ToolError extends Error {}

export type ToolDef = {
  name: string;
  group: string;
  title: string;
  description: string;
  input: z.ZodRawShape;
  readOnly?: boolean;
  destructive?: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  run: (args: any) => Promise<unknown>;
};

const czk = (minor: number) => Math.round(minor) / 100;
const iso = (d: Date | null | undefined) => (d ? d.toISOString() : null);
const categoryIds = CATEGORIES.map((c) => c.id) as [string, ...string[]];

function unwrap<T>(res: Result<T>): { message?: string; data?: T } {
  if (!res.ok) throw new ToolError(res.error);
  return { message: res.message, data: res.data };
}

async function userOrThrow(ref: string) {
  const user = await findUser(ref);
  if (!user) throw new ToolError(`Uživatel „${ref}“ neexistuje (zadej e-mail nebo id)`);
  return user;
}

async function offerOrThrow(ref: string) {
  const offer = await findOffer(ref);
  if (!offer) throw new ToolError(`Nabídka „${ref}“ neexistuje (zadej slug nebo id)`);
  return offer;
}

async function partnerOrThrow(ref: string) {
  const all = await db.query.partners.findMany();
  const p = all.find((x) => x.id === ref) ?? all.find((x) => x.name.toLowerCase() === ref.trim().toLowerCase());
  if (!p) throw new ToolError(`Partner „${ref}“ neexistuje (zadej název nebo id). Seznam: partners_list`);
  return p;
}

async function claimOrThrow(ref: string) {
  const c = await findClaim(ref);
  if (!c) throw new ToolError(`Výzva „${ref}“ neexistuje (zadej id nebo click_id)`);
  return c;
}

function offerOut(o: Awaited<ReturnType<typeof getOffers>>[number]) {
  return {
    id: o.id,
    slug: o.slug,
    title: o.title,
    partner: o.partner.name,
    category: o.category,
    total_bonus_czk: czk(o.reward + o.serviceBonus),
    service_bonus_czk: czk(o.serviceBonus),
    reward_czk: czk(o.reward),
    has_referral_code: o.hasReferralCode,
    community_codes: o.allowCommunityCodes,
    time_minutes: o.timeMinutes,
    difficulty: o.difficulty,
    confirm_days: o.confirmDays,
    featured: o.isFeatured,
    active: o.isActive,
    ends_at: iso(o.endsAt),
    approved_claims: o.completions,
  };
}

const offerFields = {
  title: z.string().describe("Název nabídky, např. „Založ si účet a 5× zaplať kartou“"),
  category: z.enum(categoryIds).describe(`Kategorie: ${categoryIds.join(", ")}`),
  reward_czk: z.number().describe("Bonus od nás v Kč, který přistane v peněžence (0 = žádný)"),
  service_bonus_czk: z.number().optional().describe("Bonus, který nováčkovi dá sama banka/služba za registraci přes doporučení, v Kč"),
  service_bonus_note: z.string().optional().describe("Jak a kdy služba svůj bonus vyplácí (max. 120 znaků)"),
  referral_code: z.string().optional().describe("Oficiální doporučovací kód, který uživatel zadá při registraci (prázdné = žádný)"),
  allow_community_codes: z.boolean().optional().describe("Povolit uživatelům sdílet vlastní doporučovací kódy (rotují se mezi nováčky)"),
  summary: z.string().describe("Krátký popis na kartu (10–200 znaků)"),
  url: z.string().describe("Odkaz s doporučením (referral/affiliate); {click_id} se nahradí ID kliknutí pro postback"),
  steps: z.string().optional().describe("Kroky ke splnění, oddělené novým řádkem nebo znakem |"),
  description: z.string().optional().describe("Delší popis nabídky"),
  terms: z.string().optional().describe("Podmínky odměny"),
  time_minutes: z.number().int().optional().describe("Kolik minut splnění zabere (výchozí 10)"),
  difficulty: z.enum(["easy", "medium", "hard"]).optional().describe("Náročnost (výchozí easy)"),
  confirm_days: z.number().int().optional().describe("Obvyklá doba ověření partnerem ve dnech (výchozí 30)"),
  requires_proof: z.boolean().optional().describe("Vyžadovat od uživatele snímek obrazovky (výchozí true)"),
  featured: z.boolean().optional().describe("Zobrazit mezi doporučenými"),
  active: z.boolean().optional().describe("Viditelná pro uživatele (výchozí true)"),
  ends_at: z.string().optional().describe("Platnost do (ISO datum, např. 2026-12-31)"),
  slug: z.string().optional().describe("Adresa nabídky; prázdné = vytvoří se z názvu"),
};

function splitSteps(s: string | undefined) {
  if (!s) return [];
  return s.split(/\n|\|/).map((x) => x.trim()).filter(Boolean);
}

export const TOOLS: ToolDef[] = [
  /* ---------------------------------------------------------------- */
  /* System                                                            */
  /* ---------------------------------------------------------------- */
  {
    name: "system_doctor",
    group: "system",
    title: "Zkontrolovat instalaci",
    description: "Ověří databázi, migrace, nastavení a vypíše, co chybí.",
    input: {},
    readOnly: true,
    run: async () => {
      const checks: { check: string; ok: boolean; detail: string }[] = [];
      try {
        await client.execute("select 1");
        checks.push({ check: "Databáze", ok: true, detail: process.env.DATABASE_URL ?? "file:./data/app.db" });
      } catch (e) {
        checks.push({ check: "Databáze", ok: false, detail: (e as Error).message });
        return { ok: false, checks };
      }
      try {
        const r = await client.execute("select count(*) as n from __drizzle_migrations");
        checks.push({ check: "Migrace", ok: Number(r.rows[0]?.n ?? 0) > 0, detail: `${r.rows[0]?.n ?? 0} použito` });
      } catch {
        checks.push({ check: "Migrace", ok: false, detail: "Nespuštěné — spusť `firststep db-migrate` nebo `npm run db:migrate`" });
      }
      try {
        const [u, o, a] = await Promise.all([
          db.$count(users),
          db.$count(partners),
          db.$count(users, eq(users.role, "admin")),
        ]);
        checks.push({ check: "Data", ok: true, detail: `${u} uživatelů, ${o} partnerů` });
        checks.push({ check: "Administrátor", ok: a > 0, detail: a > 0 ? `${a} admin(ů)` : "Žádný — vytvoř ho: firststep user-create --role admin …" });
      } catch {
        /* tables missing, reported above */
      }
      checks.push({
        check: "POSTBACK_SECRET",
        ok: !!process.env.POSTBACK_SECRET && process.env.POSTBACK_SECRET !== "zmen-me-na-dlouhy-nahodny-retezec",
        detail: !process.env.POSTBACK_SECRET
          ? "chybí — automatické potvrzování od partnerů nepůjde"
          : process.env.POSTBACK_SECRET === "zmen-me-na-dlouhy-nahodny-retezec"
            ? "je pořád ukázková hodnota z .env.example — nastav vlastní dlouhý náhodný řetězec"
            : "nastaven",
      });
      checks.push({ check: "APP_URL", ok: !!process.env.APP_URL, detail: process.env.APP_URL ?? "chybí" });
      return {
        ok: checks.every((c) => c.ok),
        checks,
        config: { min_payout_czk: czk(MIN_PAYOUT), referral_bonus_czk: czk(REFERRAL_BONUS), daily_bonus_czk: DAILY_BONUS_SCHEDULE.map(czk) },
      };
    },
  },
  {
    name: "stats_show",
    group: "system",
    title: "Přehled",
    description: "Co je potřeba vyřídit (výzvy ke schválení, výplaty) a hlavní čísla aplikace.",
    input: {},
    readOnly: true,
    run: async () => {
      const s = await stats();
      return {
        users: s.users,
        active_offers: s.activeOffers,
        claims_to_review: { count: s.claimsToReview.count, reward_czk: czk(s.claimsToReview.reward) },
        payouts_to_send: { count: s.payoutsToSend.count, amount_czk: czk(s.payoutsToSend.amount) },
        wallet_balances_total_czk: czk(s.walletBalancesTotal),
        rewards_paid_total_czk: czk(s.rewardsPaidTotal),
      };
    },
  },

  /* ---------------------------------------------------------------- */
  /* Offers                                                            */
  /* ---------------------------------------------------------------- */
  {
    name: "offers_list",
    group: "offers",
    title: "Seznam nabídek",
    description: "Doporučovací programy (bonus od služby + od nás). Filtr podle kategorie a textu, řazení.",
    input: {
      category: z.enum(categoryIds).optional().describe("Kategorie"),
      q: z.string().optional().describe("Hledaný text (název, popis, partner)"),
      sort: z.enum(["recommended", "reward", "fastest", "newest"]).optional().describe("Řazení"),
      include_inactive: z.boolean().optional().describe("Zahrnout skryté a skončené"),
      limit: z.number().int().optional().describe("Max. počet (výchozí 100)"),
    },
    readOnly: true,
    run: async (a) => {
      const list = await getOffers({
        category: a.category,
        q: a.q,
        sort: a.sort as OfferSort | undefined,
        includeInactive: a.include_inactive,
        limit: a.limit,
      });
      return { count: list.length, offers: list.map(offerOut) };
    },
  },
  {
    name: "offer_show",
    group: "offers",
    title: "Detail nabídky",
    description: "Celý obsah nabídky včetně kroků, podmínek a odkazu.",
    input: { offer: z.string().describe("Slug nebo id nabídky") },
    readOnly: true,
    run: async (a) => {
      const o = await offerOrThrow(a.offer);
      return {
        ...o,
        reward_czk: czk(o.reward),
        service_bonus_czk: czk(o.serviceBonus),
        total_bonus_czk: czk(o.reward + o.serviceBonus),
        partner: { id: o.partner.id, name: o.partner.name },
        endsAt: iso(o.endsAt),
        createdAt: iso(o.createdAt),
      };
    },
  },
  {
    name: "offer_create",
    group: "offers",
    title: "Vytvořit nabídku",
    description: "Přidá nový doporučovací program (nabídku) k partnerovi: bonus od služby, bonus od nás, kód a odkaz s doporučením.",
    input: { partner: z.string().describe("Název nebo id partnera"), ...offerFields },
    run: async (a) => {
      const p = await partnerOrThrow(a.partner);
      return unwrap(
        await saveOffer({
          partnerId: p.id,
          title: a.title,
          slug: a.slug ?? "",
          category: a.category,
          reward: a.reward_czk,
          serviceBonus: a.service_bonus_czk ?? 0,
          serviceBonusNote: a.service_bonus_note ?? "",
          referralCode: a.referral_code ?? "",
          allowCommunityCodes: a.allow_community_codes ?? false,
          summary: a.summary,
          description: a.description ?? "",
          steps: splitSteps(a.steps),
          terms: a.terms ?? "",
          url: a.url,
          timeMinutes: a.time_minutes ?? 10,
          difficulty: a.difficulty ?? "easy",
          confirmDays: a.confirm_days ?? 30,
          requiresProof: a.requires_proof ?? true,
          isActive: a.active ?? true,
          isFeatured: a.featured ?? false,
          endsAt: a.ends_at,
        }),
      );
    },
  },
  {
    name: "offer_update",
    group: "offers",
    title: "Upravit nabídku",
    description: "Změní vybraná pole nabídky; ostatní zůstanou.",
    input: {
      offer: z.string().describe("Slug nebo id nabídky"),
      partner: z.string().optional().describe("Nový partner (název nebo id)"),
      ...Object.fromEntries(Object.entries(offerFields).map(([k, v]) => [k, (v as z.ZodType).optional()])),
    },
    run: async (a) => {
      const o = await offerOrThrow(a.offer);
      const partnerId = a.partner ? (await partnerOrThrow(a.partner)).id : o.partnerId;
      return unwrap(
        await saveOffer({
          id: o.id,
          partnerId,
          title: a.title ?? o.title,
          slug: a.slug ?? o.slug,
          category: a.category ?? o.category,
          reward: a.reward_czk ?? o.reward / 100,
          serviceBonus: a.service_bonus_czk ?? o.serviceBonus / 100,
          serviceBonusNote: a.service_bonus_note ?? o.serviceBonusNote,
          referralCode: a.referral_code ?? o.referralCode ?? "",
          allowCommunityCodes: a.allow_community_codes ?? o.allowCommunityCodes,
          summary: a.summary ?? o.summary,
          description: a.description ?? o.description,
          steps: a.steps !== undefined ? splitSteps(a.steps) : o.steps,
          terms: a.terms ?? o.terms,
          url: a.url ?? o.url,
          timeMinutes: a.time_minutes ?? o.timeMinutes,
          difficulty: a.difficulty ?? o.difficulty,
          confirmDays: a.confirm_days ?? o.confirmDays,
          requiresProof: a.requires_proof ?? o.requiresProof,
          isActive: a.active ?? o.isActive,
          isFeatured: a.featured ?? o.isFeatured,
          endsAt: a.ends_at ?? (o.endsAt ? o.endsAt.toISOString() : undefined),
        }),
      );
    },
  },
  {
    name: "offer_set_active",
    group: "offers",
    title: "Zveřejnit / skrýt nabídku",
    description: "Zapne nebo vypne viditelnost nabídky.",
    input: { offer: z.string().describe("Slug nebo id"), active: z.boolean().describe("true = zveřejnit, false = skrýt") },
    run: async (a) => unwrap(await setOfferActive((await offerOrThrow(a.offer)).id, a.active)),
  },
  {
    name: "offer_delete",
    group: "offers",
    title: "Smazat nabídku",
    description: "Smaže nabídku bez vyplacených odměn (jinak ji skryj).",
    input: { offer: z.string().describe("Slug nebo id") },
    destructive: true,
    run: async (a) => unwrap(await deleteOffer((await offerOrThrow(a.offer)).id)),
  },

  /* ---------------------------------------------------------------- */
  /* Partners                                                          */
  /* ---------------------------------------------------------------- */
  {
    name: "partners_list",
    group: "partners",
    title: "Seznam partnerů",
    description: "Partneři a počet jejich nabídek.",
    input: {},
    readOnly: true,
    run: async () =>
      (await listPartners()).map(({ partner: p, offerCount }) => ({
        id: p.id,
        name: p.name,
        color: p.color,
        website: p.website,
        offers: offerCount,
      })),
  },
  {
    name: "partner_create",
    group: "partners",
    title: "Přidat partnera",
    description: "Nový partner (banka, operátor, e-shop…).",
    input: {
      name: z.string().describe("Název"),
      color: z.string().optional().describe("Barva monogramu, např. #0ea5e9"),
      website: z.string().optional().describe("Web (https://…)"),
      description: z.string().optional().describe("Popis"),
    },
    run: async (a) => unwrap(await savePartner({ name: a.name, color: a.color, website: a.website, description: a.description })),
  },
  {
    name: "partner_update",
    group: "partners",
    title: "Upravit partnera",
    description: "Změní vybraná pole partnera.",
    input: {
      partner: z.string().describe("Název nebo id"),
      name: z.string().optional(),
      color: z.string().optional(),
      website: z.string().optional(),
      description: z.string().optional(),
    },
    run: async (a) => {
      const p = await partnerOrThrow(a.partner);
      return unwrap(
        await savePartner({
          id: p.id,
          name: a.name ?? p.name,
          color: a.color ?? p.color,
          website: a.website ?? p.website ?? undefined,
          logoUrl: p.logoUrl ?? undefined,
          description: a.description ?? p.description,
        }),
      );
    },
  },
  {
    name: "partner_delete",
    group: "partners",
    title: "Smazat partnera",
    description: "Smaže partnera bez nabídek.",
    input: { partner: z.string().describe("Název nebo id") },
    destructive: true,
    run: async (a) => unwrap(await deletePartner((await partnerOrThrow(a.partner)).id)),
  },

  /* ---------------------------------------------------------------- */
  /* Claims                                                            */
  /* ---------------------------------------------------------------- */
  {
    name: "claims_list",
    group: "claims",
    title: "Výzvy uživatelů",
    description: "Výzvy podle stavu: started (rozpracované), submitted (ke schválení), approved, rejected.",
    input: {
      status: z.enum(["started", "submitted", "approved", "rejected"]).optional().describe("Stav"),
      user: z.string().optional().describe("E-mail nebo id uživatele"),
      offer: z.string().optional().describe("Slug nebo id nabídky"),
      limit: z.number().int().optional().describe("Max. počet (výchozí 50)"),
    },
    readOnly: true,
    run: async (a) => {
      const rows = await listClaims({
        status: a.status,
        userId: a.user ? (await userOrThrow(a.user)).id : undefined,
        offerId: a.offer ? (await offerOrThrow(a.offer)).id : undefined,
        limit: a.limit,
      });
      return rows.map((c) => ({
        id: c.id,
        click_id: c.clickId,
        status: c.status,
        reward_czk: czk(c.reward),
        user: c.user.email,
        offer: c.offer.slug,
        note: c.note,
        proof_url: c.proofUrl,
        admin_note: c.adminNote,
        started_at: iso(c.startedAt),
        submitted_at: iso(c.submittedAt),
        decided_at: iso(c.decidedAt),
      }));
    },
  },
  {
    name: "claim_approve",
    group: "claims",
    title: "Schválit výzvu",
    description: "Schválí výzvu a připíše odměnu do peněženky (i bonus za pozvánku). Opakované volání nic nepřipíše dvakrát.",
    input: { claim: z.string().describe("Id výzvy nebo click_id"), note: z.string().optional().describe("Interní poznámka") },
    run: async (a) => {
      const c = await claimOrThrow(a.claim);
      const res = await approveClaim(c.id, a.note ?? null);
      if ("error" in res && res.error) throw new ToolError(res.error);
      return { ok: true, already: "already" in res ? res.already : false, reward_czk: czk(c.reward) };
    },
  },
  {
    name: "claim_reject",
    group: "claims",
    title: "Zamítnout výzvu",
    description: "Zamítne výzvu s důvodem, který uvidí uživatel.",
    input: { claim: z.string().describe("Id výzvy nebo click_id"), reason: z.string().min(3).describe("Důvod pro uživatele") },
    run: async (a) => {
      const res = await rejectClaim((await claimOrThrow(a.claim)).id, a.reason);
      if ("error" in res && res.error) throw new ToolError(res.error);
      return { ok: true };
    },
  },

  /* ---------------------------------------------------------------- */
  /* Payouts                                                           */
  /* ---------------------------------------------------------------- */
  {
    name: "payouts_list",
    group: "payouts",
    title: "Výběry",
    description: "Žádosti o výběr: requested (ke zpracování), paid, rejected.",
    input: {
      status: z.enum(["requested", "paid", "rejected"]).optional().describe("Stav"),
      limit: z.number().int().optional(),
    },
    readOnly: true,
    run: async (a) =>
      (await listPayouts({ status: a.status, limit: a.limit })).map((p) => ({
        id: p.id,
        status: p.status,
        amount_czk: czk(p.amount),
        account: p.account,
        account_name: p.accountName,
        user: p.user.email,
        created_at: iso(p.createdAt),
        processed_at: iso(p.processedAt),
        admin_note: p.adminNote,
      })),
  },
  {
    name: "payout_mark_paid",
    group: "payouts",
    title: "Označit výběr jako odeslaný",
    description: "Po odeslání bankovního převodu označí výběr jako vyplacený a pošle uživateli oznámení.",
    input: { payout: z.string().describe("Id výběru") },
    run: async (a) => {
      const res = await markPayoutPaid(a.payout);
      if ("error" in res && res.error) throw new ToolError(res.error);
      return { ok: true };
    },
  },
  {
    name: "payout_reject",
    group: "payouts",
    title: "Zamítnout výběr",
    description: "Zamítne výběr a vrátí peníze do peněženky uživatele.",
    input: { payout: z.string().describe("Id výběru"), reason: z.string().min(3).describe("Důvod pro uživatele") },
    run: async (a) => {
      const res = await rejectPayout(a.payout, a.reason);
      if ("error" in res && res.error) throw new ToolError(res.error);
      return { ok: true };
    },
  },
  {
    name: "payout_request",
    group: "payouts",
    title: "Požádat o výběr za uživatele",
    description: "Vytvoří žádost o výběr z peněženky uživatele (podpora / testování).",
    input: {
      user: z.string().describe("E-mail nebo id"),
      amount_czk: z.number().int().describe("Částka v Kč"),
      account: z.string().describe("Číslo účtu (123-456/0800) nebo IBAN"),
      name: z.string().describe("Jméno majitele účtu"),
    },
    run: async (a) => {
      const u = await userOrThrow(a.user);
      const account = validAccount(a.account);
      if (!account) throw new ToolError("Číslo účtu nebo IBAN není platné");
      const res = await requestPayout(u.id, { amount: a.amount_czk * 100, account, name: a.name });
      if ("error" in res) throw new ToolError(res.error ?? "Výběr se nepodařil");
      const [p] = await db.select({ id: payouts.id }).from(payouts).where(eq(payouts.userId, u.id)).orderBy(sql`${payouts.createdAt} desc`).limit(1);
      return { ok: true, payout_id: p?.id };
    },
  },

  /* ---------------------------------------------------------------- */
  /* Users & wallet                                                    */
  /* ---------------------------------------------------------------- */
  {
    name: "users_list",
    group: "users",
    title: "Uživatelé",
    description: "Uživatelé se zůstatkem, počtem splněných výzev a pozvaných.",
    input: { q: z.string().optional().describe("Jméno nebo e-mail"), limit: z.number().int().optional() },
    readOnly: true,
    run: async (a) =>
      (await listUsers({ q: a.q, limit: a.limit })).map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        balance_czk: czk(u.balance),
        approved_claims: u.approvedClaims,
        invited: u.invited,
        referral_code: u.referralCode,
        created_at: iso(u.createdAt),
      })),
  },
  {
    name: "user_show",
    group: "users",
    title: "Detail uživatele",
    description: "Peněženka, výzvy a výběry jednoho uživatele.",
    input: { user: z.string().describe("E-mail nebo id") },
    readOnly: true,
    run: async (a) => {
      const d = await userDetail(a.user);
      if (!d) throw new ToolError(`Uživatel „${a.user}“ neexistuje`);
      return {
        user: { ...d.user, createdAt: iso(d.user.createdAt) },
        wallet: {
          balance_czk: czk(d.wallet.balance),
          pending_czk: czk(d.wallet.pending),
          earned_czk: czk(d.wallet.earned),
          paid_out_czk: czk(d.wallet.paidOut),
        },
        claims: d.claims.map((c) => ({ id: c.id, offer: c.offer.slug, status: c.status, reward_czk: czk(c.reward) })),
        payouts: d.payouts.map((p) => ({ id: p.id, status: p.status, amount_czk: czk(p.amount) })),
      };
    },
  },
  {
    name: "user_create",
    group: "users",
    title: "Vytvořit účet",
    description: "Založí uživatele (např. prvního administrátora).",
    input: {
      email: z.string().describe("E-mail"),
      name: z.string().describe("Jméno"),
      password: z.string().describe("Heslo (min. 8 znaků)"),
      role: z.enum(["user", "admin"]).optional().describe("Role (výchozí user)"),
    },
    run: async (a) => {
      const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      let code = "";
      do code = Array.from(randomBytes(7), (b) => alphabet[b % alphabet.length]).join("");
      while (await db.query.users.findFirst({ where: eq(users.referralCode, code) }));
      return unwrap(await createUser({ email: a.email, name: a.name, password: a.password, role: a.role ?? "user" }, code));
    },
  },
  {
    name: "user_set_role",
    group: "users",
    title: "Změnit roli",
    description: "Udělá z uživatele administrátora nebo naopak.",
    input: { user: z.string().describe("E-mail nebo id"), role: z.enum(["user", "admin"]) },
    run: async (a) => unwrap(await setUserRole((await userOrThrow(a.user)).id, a.role)),
  },
  {
    name: "balance_adjust",
    group: "users",
    title: "Upravit zůstatek",
    description: "Ruční připsání (kladná částka) nebo odečtení (záporná) z peněženky s důvodem.",
    input: {
      user: z.string().describe("E-mail nebo id"),
      amount_czk: z.number().describe("Částka v Kč, záporná = odečíst"),
      reason: z.string().describe("Důvod, uvidí ho uživatel v pohybech"),
    },
    run: async (a) => unwrap(await adjustBalance({ userId: (await userOrThrow(a.user)).id, amount: a.amount_czk, description: a.reason })),
  },
  {
    name: "wallet_show",
    group: "users",
    title: "Peněženka uživatele",
    description: "Zůstatek, čekající odměny, denní bonus.",
    input: { user: z.string().describe("E-mail nebo id") },
    readOnly: true,
    run: async (a) => {
      const u = await userOrThrow(a.user);
      const [w, level] = await Promise.all([getWalletSummary(u.id), getLevel(u.id)]);
      const daily = dailyState(u);
      return {
        level: { level: level.level, name: level.name, xp: level.xp, next_level_xp: level.to },
        wallet_activated: !!u.walletActivatedAt,
        balance_czk: czk(w.balance),
        pending_czk: czk(w.pending),
        pending_claims: w.pendingCount,
        earned_czk: czk(w.earned),
        paid_out_czk: czk(w.paidOut),
        can_withdraw: w.balance >= MIN_PAYOUT,
        daily_bonus: { claimed_today: daily.claimedToday, streak: daily.currentStreak, next_czk: czk(daily.nextAmount) },
      };
    },
  },
  {
    name: "daily_bonus_claim",
    group: "users",
    title: "Vyzvednout denní bonus",
    description: "Vyzvedne dnešní denní bonus za uživatele (testování).",
    input: { user: z.string().describe("E-mail nebo id") },
    run: async (a) => {
      const res = await claimDailyBonus((await userOrThrow(a.user)).id);
      if ("error" in res) throw new ToolError(res.error ?? "Nepodařilo se");
      return { ok: true, amount_czk: czk(res.amount), streak: res.streak };
    },
  },
  {
    name: "notifications_list",
    group: "users",
    title: "Oznámení uživatele",
    description: "Posledních 30 oznámení uživatele.",
    input: { user: z.string().describe("E-mail nebo id"), limit: z.number().int().optional() },
    readOnly: true,
    run: async (a) =>
      (await listNotifications((await userOrThrow(a.user)).id, a.limit ?? 30)).map((n) => ({
        type: n.type,
        title: n.title,
        body: n.body,
        read: n.isRead,
        created_at: iso(n.createdAt),
      })),
  },

  /* ---------------------------------------------------------------- */
  /* Spending insights                                                 */
  /* ---------------------------------------------------------------- */
  {
    name: "insights_show",
    group: "insights",
    title: "Analýza plateb a tipy",
    description: "Z nahraného výpisu: měsíční příjmy a výdaje, kategorie, pravidelné platby (včetně zdražení) a tipy Ušetřit / Chránit se / Vydělat s odpovídající nabídkou.",
    input: { user: z.string().describe("E-mail nebo id") },
    readOnly: true,
    run: async (a) => {
      const u = await userOrThrow(a.user);
      const r = await analyze(u.id);
      if (r.lines === 0) return { lines: 0, message: "Uživatel zatím nenahrál výpis (statement_import)." };
      return {
        lines: r.lines,
        months: r.months,
        monthly_in_czk: czk(r.monthlyIn),
        monthly_out_czk: czk(r.monthlyOut),
        categories: r.categories.map((c) => ({ category: SPEND_META[c.category].label, monthly_czk: czk(c.monthly) })),
        recurring: r.recurring.map((x) => ({ name: x.name, category: SPEND_META[x.category].label, last_czk: czk(x.last), increased: x.increased })),
        tips: r.insights.map((i) => ({
          pillar: i.pillar,
          message: i.message,
          body: i.body,
          offer: i.offer ? { slug: i.offer.slug, reward_czk: czk(i.offer.reward) } : null,
        })),
      };
    },
  },
  {
    name: "statement_import",
    group: "insights",
    title: "Nahrát výpis z banky",
    description: "Nahraje CSV výpis uživatele (cesta k souboru) nebo ukázková data (demo=true), nahradí předchozí a pošle tipy do Zpráv.",
    input: {
      user: z.string().describe("E-mail nebo id"),
      file: z.string().optional().describe("Cesta k CSV souboru s výpisem"),
      demo: z.boolean().optional().describe("Použít ukázková data místo souboru"),
    },
    run: async (a) => {
      const u = await userOrThrow(a.user);
      if (!a.file && !a.demo) throw new ToolError("Zadej --file cesta/k/vypisu.csv nebo --demo");
      const csv = a.demo ? demoStatementCsv() : await readFile(a.file, "utf8");
      const res = await importStatement(u.id, csv);
      if (!res.ok) throw new ToolError(res.error);
      return { ok: true, imported: res.imported, skipped: res.skipped, tips: res.analysis.insights.length };
    },
  },
  {
    name: "statement_delete",
    group: "insights",
    title: "Smazat výpis",
    description: "Smaže nahrané platby uživatele a tipy z nich.",
    input: { user: z.string().describe("E-mail nebo id") },
    destructive: true,
    run: async (a) => {
      await deleteStatement((await userOrThrow(a.user)).id);
      return { ok: true };
    },
  },
  {
    name: "wallet_activate",
    group: "users",
    title: "Aktivovat peněženku",
    description: "Uloží účet pro výplaty a při první aktivaci připíše jednorázový bonus.",
    input: {
      user: z.string().describe("E-mail nebo id"),
      account: z.string().describe("Číslo účtu nebo IBAN"),
      name: z.string().describe("Jméno majitele účtu"),
    },
    run: async (a) => {
      const u = await userOrThrow(a.user);
      const account = validAccount(a.account);
      if (!account) throw new ToolError("Číslo účtu nebo IBAN není platné");
      const res = await activateWallet(u.id, account, a.name);
      return { ok: true, bonus_czk: czk(res.bonus) };
    },
  },
  {
    name: "codes_list",
    group: "referrals",
    title: "Kódy od komunity",
    description: "Doporučovací kódy, které sdílí uživatelé (nejvíc nahlášené nahoře).",
    input: {
      status: z.enum(["active", "hidden"]).optional().describe("Filtr: active = v rotaci, hidden = skryté"),
      offer: z.string().optional().describe("Jen kódy k tomuto programu (slug nebo id)"),
      limit: z.number().int().optional().describe("Max. počet (výchozí 200)"),
    },
    readOnly: true,
    run: async (a) => {
      const offerId = a.offer ? (await offerOrThrow(a.offer)).id : null;
      const list = (await listCodes({ status: a.status, limit: a.limit })).filter((c) => !offerId || c.offerId === offerId);
      return {
        count: list.length,
        codes: list.map((c) => ({
          id: c.id,
          offer: c.offer.slug,
          code: c.code,
          url: c.url,
          user: c.user.email,
          status: c.status,
          reports: c.reports,
          created_at: iso(c.createdAt),
        })),
      };
    },
  },
  {
    name: "code_add",
    group: "referrals",
    title: "Přidat kód uživatele",
    description: "Uloží (nebo přepíše) doporučovací kód či odkaz, který uživatel sdílí u programu s povolenými kódy od komunity.",
    input: {
      user: z.string().describe("E-mail nebo id uživatele"),
      offer: z.string().describe("Slug nebo id programu"),
      code: z.string().optional().describe("Doporučovací kód"),
      url: z.string().optional().describe("Doporučovací odkaz (https://…)"),
    },
    run: async (a) => {
      const u = await userOrThrow(a.user);
      const o = await offerOrThrow(a.offer);
      const res = await saveUserCode(u.id, o.id, { code: a.code, url: a.url });
      if (!res.ok) throw new ToolError(res.error);
      return { ok: true };
    },
  },
  {
    name: "code_assign",
    group: "referrals",
    title: "Přidělit kód nováčkovi",
    description: "Vrátí kód od komunity, který uživatel u programu dostal; poprvé ho přidělí v rotaci (nejméně použitý) a upozorní majitele kódu.",
    input: { user: z.string().describe("E-mail nebo id uživatele"), offer: z.string().describe("Slug nebo id programu") },
    run: async (a) => {
      const u = await userOrThrow(a.user);
      const o = await offerOrThrow(a.offer);
      if (!o.allowCommunityCodes) throw new ToolError("U tohoto programu se kódy od komunity nesdílejí");
      const code = await assignCode(o.id, u.id);
      return code ? { ok: true, code } : { ok: false, message: "Žádný volný kód od komunity" };
    },
  },
  {
    name: "code_set_status",
    group: "referrals",
    title: "Skrýt / obnovit kód",
    description: "Skryje kód z rotace, nebo ho vrátí zpět (nahlášení se vynulují).",
    input: { code_id: z.string().describe("Id kódu (z codes_list)"), status: z.enum(["active", "hidden"]) },
    run: async (a) => {
      if (!(await setCodeStatus(a.code_id, a.status))) throw new ToolError(`Kód „${a.code_id}“ neexistuje`);
      return { ok: true };
    },
  },
  {
    name: "suggestions_list",
    group: "referrals",
    title: "Návrhy programů",
    description: "Služby s bonusem za doporučení, které navrhli uživatelé.",
    input: { status: z.enum(["new", "added", "declined"]).optional().describe("Filtr podle stavu") },
    readOnly: true,
    run: async (a) => {
      const list = await listSuggestions(a.status);
      return {
        count: list.length,
        suggestions: list.map((x) => ({ id: x.id, name: x.name, url: x.url, bonus: x.bonus, status: x.status, created_at: iso(x.createdAt) })),
      };
    },
  },
  {
    name: "suggestion_set_status",
    group: "referrals",
    title: "Vyřídit návrh programu",
    description: "Označí návrh jako přidaný do katalogu nebo zamítnutý.",
    input: { id: z.string().describe("Id návrhu"), status: z.enum(["new", "added", "declined"]) },
    run: async (a) => {
      await setSuggestionStatus(a.id, a.status);
      return { ok: true };
    },
  },
];

export function findTool(name: string) {
  const key = name.replace(/-/g, "_");
  return TOOLS.find((t) => t.name === key) ?? null;
}

export const GROUP_LABEL: Record<string, string> = {
  system: "Systém",
  offers: "Nabídky (doporučovací programy)",
  referrals: "Kódy od komunity a návrhy",
  partners: "Partneři",
  claims: "Výzvy",
  payouts: "Výběry",
  users: "Uživatelé a peněženky",
  insights: "Analýza plateb",
};
