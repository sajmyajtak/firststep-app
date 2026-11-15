"use server";

import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { CATEGORIES } from "@/lib/constants";
import { db } from "@/lib/db";
import { claims, offers, partners, transactions, users } from "@/lib/db/schema";
import { slugify } from "@/lib/utils";
import { approveClaim, markPayoutPaid, rejectClaim, rejectPayout } from "@/lib/wallet";
import type { FormState } from "./types";

const categoryIds = CATEGORIES.map((c) => c.id) as [string, ...string[]];

/* ------------------------------------------------------------------ */
/* Claims & payouts                                                     */
/* ------------------------------------------------------------------ */

export async function approveClaimAction(claimId: string) {
  await requireAdmin();
  const res = await approveClaim(claimId);
  revalidatePath("/", "layout");
  return res;
}

export async function rejectClaimAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const claimId = String(formData.get("claimId") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();
  if (reason.length < 3) return { fieldErrors: { reason: ["Napiš uživateli důvod zamítnutí"] } };
  const res = await rejectClaim(claimId, reason.slice(0, 500));
  if ("error" in res && res.error) return { error: res.error };
  revalidatePath("/", "layout");
  return { success: "Výzva zamítnuta", ts: Date.now() };
}

export async function markPayoutPaidAction(payoutId: string) {
  await requireAdmin();
  const res = await markPayoutPaid(payoutId);
  revalidatePath("/", "layout");
  return res;
}

export async function rejectPayoutAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const payoutId = String(formData.get("payoutId") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();
  if (reason.length < 3) return { fieldErrors: { reason: ["Napiš důvod"] } };
  const res = await rejectPayout(payoutId, reason.slice(0, 500));
  if ("error" in res && res.error) return { error: res.error };
  revalidatePath("/", "layout");
  return { success: "Výběr zamítnut a peníze vráceny", ts: Date.now() };
}

const adjustSchema = z.object({
  userId: z.string().min(1),
  amount: z.coerce
    .number({ error: "Zadej částku" })
    .refine((n) => n !== 0 && Math.abs(n) <= 100000, "Zadej nenulovou částku do 100 000 Kč"),
  description: z.string().trim().min(3, "Napiš důvod").max(200),
});

export async function adjustBalanceAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = adjustSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  await db.insert(transactions).values({
    userId: parsed.data.userId,
    type: "adjustment",
    amount: Math.round(parsed.data.amount * 100),
    description: parsed.data.description,
  });
  revalidatePath("/", "layout");
  return { success: "Zůstatek upraven", ts: Date.now() };
}

export async function setUserRoleAction(userId: string, role: "user" | "admin") {
  const admin = await requireAdmin();
  if (admin.id === userId) return { error: "Sám sobě roli měnit nemůžeš" };
  await db.update(users).set({ role }).where(eq(users.id, userId));
  revalidatePath("/", "layout");
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Partners                                                             */
/* ------------------------------------------------------------------ */

const partnerSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Zadej název").max(60),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Neplatná barva"),
  logoUrl: z
    .string()
    .trim()
    .max(500)
    .transform((v) => (v === "" ? null : v)),
  website: z
    .string()
    .trim()
    .max(300)
    .refine((v) => v === "" || /^https?:\/\//.test(v), "Zadej adresu začínající https://")
    .transform((v) => (v === "" ? null : v)),
  description: z.string().trim().max(1000),
});

export async function savePartnerAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = partnerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  const { id, ...values } = parsed.data;
  if (id) await db.update(partners).set(values).where(eq(partners.id, id));
  else await db.insert(partners).values(values);
  revalidatePath("/", "layout");
  return { success: id ? "Partner uložen" : "Partner přidán", ts: Date.now() };
}

export async function deletePartnerAction(partnerId: string) {
  await requireAdmin();
  const used = await db.$count(offers, eq(offers.partnerId, partnerId));
  if (used > 0) return { error: "Partner má nabídky — nejdřív je smaž nebo přesuň." };
  await db.delete(partners).where(eq(partners.id, partnerId));
  revalidatePath("/", "layout");
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Offers                                                               */
/* ------------------------------------------------------------------ */

const offerSchema = z.object({
  id: z.string().optional(),
  partnerId: z.string().min(1, "Vyber partnera"),
  title: z.string().trim().min(5, "Zadej název nabídky").max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .max(80)
    .refine((v) => v === "" || /^[a-z0-9-]+$/.test(v), "Jen malá písmena, čísla a pomlčky"),
  category: z.enum(categoryIds, { error: "Vyber kategorii" }),
  reward: z.coerce.number({ error: "Zadej odměnu" }).min(1, "Odměna musí být aspoň 1 Kč").max(100000),
  summary: z.string().trim().min(10, "Napiš krátký popis").max(200),
  description: z.string().trim().max(5000),
  steps: z.string().max(4000),
  terms: z.string().trim().max(5000),
  url: z
    .string()
    .trim()
    .refine((v) => /^https?:\/\//.test(v), "Zadej adresu začínající https://"),
  timeMinutes: z.coerce.number().int().min(1).max(10000),
  difficulty: z.enum(["easy", "medium", "hard"]),
  confirmDays: z.coerce.number().int().min(0).max(365),
  requiresProof: z.string().optional(),
  isActive: z.string().optional(),
  isFeatured: z.string().optional(),
  endsAt: z.string().optional(),
});

export async function saveOfferAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = offerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  const d = parsed.data;

  const slug = d.slug || slugify(d.title);
  const clash = await db.query.offers.findFirst({
    where: d.id ? and(eq(offers.slug, slug), ne(offers.id, d.id)) : eq(offers.slug, slug),
  });
  if (clash) return { fieldErrors: { slug: ["Tahle adresa už existuje"] } };

  let endsAt: Date | null = null;
  if (d.endsAt) {
    endsAt = new Date(d.endsAt);
    if (Number.isNaN(endsAt.getTime())) return { fieldErrors: { endsAt: ["Neplatné datum"] } };
  }

  const values = {
    partnerId: d.partnerId,
    title: d.title,
    slug,
    category: d.category,
    reward: Math.round(d.reward * 100),
    summary: d.summary,
    description: d.description,
    steps: d.steps
      .split("\n")
      .map((s) => s.replace(/^\s*(\d+[.)]|[-•*])\s*/, "").trim())
      .filter(Boolean)
      .slice(0, 12),
    terms: d.terms,
    url: d.url,
    timeMinutes: d.timeMinutes,
    difficulty: d.difficulty,
    confirmDays: d.confirmDays,
    requiresProof: d.requiresProof === "on",
    isActive: d.isActive === "on",
    isFeatured: d.isFeatured === "on",
    endsAt,
  };

  if (d.id) await db.update(offers).set(values).where(eq(offers.id, d.id));
  else await db.insert(offers).values(values);
  revalidatePath("/", "layout");
  redirect("/admin/nabidky?saved=1");
}

export async function setOfferActiveAction(offerId: string, active: boolean) {
  await requireAdmin();
  await db.update(offers).set({ isActive: active }).where(eq(offers.id, offerId));
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteOfferAction(offerId: string) {
  await requireAdmin();
  const approved = await db.$count(claims, and(eq(claims.offerId, offerId), eq(claims.status, "approved")));
  if (approved > 0) return { error: "Nabídka má vyplacené odměny — místo smazání ji deaktivuj." };
  await db.delete(offers).where(eq(offers.id, offerId));
  revalidatePath("/", "layout");
  return { ok: true };
}
