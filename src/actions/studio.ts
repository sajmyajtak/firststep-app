"use server";

import { and, eq, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentCreator, requireCreator, requireUser } from "@/lib/auth";
import { CATEGORIES, RESERVED_SLUGS } from "@/lib/constants";
import { db } from "@/lib/db";
import { creators, memberships, posts, tiers, type CreatorLinks } from "@/lib/db/schema";
import { notifyMany } from "@/lib/notify";
import type { FormState } from "./types";

const categoryIds = CATEGORIES.map((c) => c.id) as [string, ...string[]];

const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Adresa musí mít aspoň 3 znaky")
  .max(40, "Maximálně 40 znaků")
  .regex(/^[a-z0-9][a-z0-9-]*[a-z0-9]$/, "Jen malá písmena, čísla a pomlčky")
  .refine((s) => !RESERVED_SLUGS.has(s), "Tahle adresa je rezervovaná");

const imageUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || v.startsWith("/") || /^https?:\/\//.test(v), "Neplatná adresa obrázku")
  .transform((v) => (v === "" ? null : v));

async function slugTaken(slug: string, exceptId?: string) {
  const row = await db.query.creators.findFirst({
    where: exceptId ? and(eq(creators.slug, slug), ne(creators.id, exceptId)) : eq(creators.slug, slug),
  });
  return !!row;
}

/* ------------------------------------------------------------------ */
/* Onboarding                                                          */
/* ------------------------------------------------------------------ */

const onboardingSchema = z.object({
  name: z.string().trim().min(2, "Zadej aspoň 2 znaky").max(60),
  slug: slugSchema,
  category: z.enum(categoryIds, { error: "Vyber kategorii" }),
  headline: z.string().trim().min(3, "Napiš, co tvoříš").max(90, "Maximálně 90 znaků"),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#7c5cff"),
  starterTiers: z.string().optional(),
});

export async function createCreatorAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("/studio/onboarding");
  if (await getCurrentCreator()) redirect("/studio");

  const parsed = onboardingSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  const data = parsed.data;
  if (await slugTaken(data.slug)) return { fieldErrors: { slug: ["Tahle adresa je už obsazená"] } };

  const [creator] = await db
    .insert(creators)
    .values({
      userId: user.id,
      slug: data.slug,
      name: data.name,
      category: data.category,
      headline: data.headline,
      accentColor: data.accentColor,
      avatarUrl: user.avatarUrl,
      about: "",
    })
    .returning();

  if (data.starterTiers === "on") {
    await db.insert(tiers).values([
      {
        creatorId: creator!.id,
        name: "Podporovatel",
        price: 9900,
        description: "Pro všechny, kdo chtějí tvorbu podpořit.",
        benefits: ["Příspěvky jen pro členy", "Můj upřímný dík ❤️"],
        position: 0,
      },
      {
        creatorId: creator!.id,
        name: "Fanoušek",
        price: 24900,
        description: "Nejoblíbenější volba — vše z předchozí úrovně a k tomu víc.",
        benefits: ["Vše z úrovně Podporovatel", "Exkluzivní obsah ze zákulisí", "Přednostní přístup"],
        position: 1,
      },
      {
        creatorId: creator!.id,
        name: "Mecenáš",
        price: 59900,
        description: "Pro ty, kdo chtějí být u toho naplno.",
        benefits: ["Vše z úrovně Fanoušek", "Jméno v poděkování", "Měsíční Q&A naživo"],
        position: 2,
      },
    ]);
  }

  revalidatePath("/", "layout");
  redirect("/studio?welcome=1");
}

/* ------------------------------------------------------------------ */
/* Creator page                                                         */
/* ------------------------------------------------------------------ */

const pageSchema = z.object({
  name: z.string().trim().min(2, "Zadej aspoň 2 znaky").max(60),
  slug: slugSchema,
  category: z.enum(categoryIds, { error: "Vyber kategorii" }),
  headline: z.string().trim().min(3, "Napiš, co tvoříš").max(90, "Maximálně 90 znaků"),
  about: z.string().trim().max(5000, "Maximálně 5000 znaků"),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Neplatná barva"),
  avatarUrl: imageUrl,
  coverUrl: imageUrl,
  isPublished: z.string().optional(),
});

export async function updateCreatorPageAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const { creator } = await requireCreator();
  const parsed = pageSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  const data = parsed.data;
  if (await slugTaken(data.slug, creator.id)) {
    return { fieldErrors: { slug: ["Tahle adresa je už obsazená"] } };
  }

  const labels = formData.getAll("linkLabel").map(String);
  const urls = formData.getAll("linkUrl").map(String);
  const links: CreatorLinks = [];
  for (let i = 0; i < Math.min(labels.length, urls.length, 6); i++) {
    const label = labels[i]!.trim().slice(0, 40);
    const url = urls[i]!.trim();
    if (!url) continue;
    const normalized = /^https?:\/\//.test(url) ? url : `https://${url}`;
    try {
      new URL(normalized);
    } catch {
      return { fieldErrors: { links: [`Odkaz „${url}“ není platná adresa`] } };
    }
    links.push({ label: label || new URL(normalized).hostname.replace(/^www\./, ""), url: normalized });
  }

  await db
    .update(creators)
    .set({
      name: data.name,
      slug: data.slug,
      category: data.category,
      headline: data.headline,
      about: data.about,
      accentColor: data.accentColor,
      avatarUrl: data.avatarUrl,
      coverUrl: data.coverUrl,
      links,
      isPublished: data.isPublished === "on",
    })
    .where(eq(creators.id, creator.id));

  revalidatePath("/", "layout");
  return { success: "Stránka uložena", ts: Date.now() };
}

/* ------------------------------------------------------------------ */
/* Tiers                                                                */
/* ------------------------------------------------------------------ */

const tierSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Zadej název úrovně").max(50),
  price: z.coerce
    .number({ error: "Zadej cenu" })
    .int("Cena musí být celé číslo")
    .min(20, "Minimální cena je 20 Kč")
    .max(50000, "Maximální cena je 50 000 Kč"),
  description: z.string().trim().max(600, "Maximálně 600 znaků"),
  benefits: z.string().max(3000),
  maxMembers: z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : Number(v)))
    .refine((v) => v === null || (Number.isInteger(v) && v > 0 && v < 1_000_000), "Neplatný limit"),
  imageUrl: imageUrl,
});

export async function saveTierAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const { creator } = await requireCreator();
  const parsed = tierSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  const data = parsed.data;
  const benefits = data.benefits
    .split("\n")
    .map((b) => b.replace(/^[-•*]\s*/, "").trim())
    .filter(Boolean)
    .slice(0, 12);

  const values = {
    name: data.name,
    price: data.price * 100,
    description: data.description,
    benefits,
    maxMembers: data.maxMembers,
    imageUrl: data.imageUrl,
  };

  if (data.id) {
    const tier = await db.query.tiers.findFirst({
      where: and(eq(tiers.id, data.id), eq(tiers.creatorId, creator.id)),
    });
    if (!tier) return { error: "Úroveň nebyla nalezena" };
    await db.update(tiers).set(values).where(eq(tiers.id, tier.id));
  } else {
    const [{ count }] = (await db
      .select({ count: sql<number>`count(*)`.mapWith(Number) })
      .from(tiers)
      .where(eq(tiers.creatorId, creator.id))) as [{ count: number }];
    if (count >= 10) return { error: "Můžeš mít maximálně 10 úrovní" };
    await db.insert(tiers).values({ ...values, creatorId: creator.id, position: count });
  }

  revalidatePath("/", "layout");
  redirect("/studio/tiers?saved=1");
}

export async function setTierArchivedAction(tierId: string, archived: boolean) {
  const { creator } = await requireCreator();
  await db
    .update(tiers)
    .set({ isArchived: archived })
    .where(and(eq(tiers.id, tierId), eq(tiers.creatorId, creator.id)));
  revalidatePath("/", "layout");
}

export async function deleteTierAction(tierId: string) {
  const { creator } = await requireCreator();
  const [{ count }] = (await db
    .select({ count: sql<number>`count(*)`.mapWith(Number) })
    .from(memberships)
    .where(eq(memberships.tierId, tierId))) as [{ count: number }];
  if (count > 0) {
    return { error: "Úroveň má členy — místo smazání ji archivuj." };
  }
  await db.delete(tiers).where(and(eq(tiers.id, tierId), eq(tiers.creatorId, creator.id)));
  revalidatePath("/", "layout");
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Posts                                                                */
/* ------------------------------------------------------------------ */

const postSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(2, "Zadej název příspěvku").max(140, "Maximálně 140 znaků"),
  body: z.string().trim().max(20000, "Příspěvek je příliš dlouhý"),
  videoUrl: z
    .string()
    .trim()
    .max(500)
    .refine((v) => v === "" || /^https?:\/\//.test(v), "Zadej platný odkaz na video")
    .transform((v) => (v === "" ? null : v)),
  access: z.enum(["public", "members", "paid"]),
  minTierId: z
    .string()
    .optional()
    .transform((v) => (v ? v : null)),
  isPinned: z.string().optional(),
  publishAt: z.string().optional(),
});

export async function savePostAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const { creator } = await requireCreator();
  const parsed = postSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  const data = parsed.data;

  let images: string[] = [];
  try {
    const raw = JSON.parse(String(formData.get("images") ?? "[]"));
    if (Array.isArray(raw)) {
      images = raw
        .filter((u): u is string => typeof u === "string" && (u.startsWith("/") || /^https?:\/\//.test(u)))
        .slice(0, 10);
    }
  } catch {
    images = [];
  }

  let minTierId: string | null = null;
  if (data.access === "paid" && data.minTierId) {
    const tier = await db.query.tiers.findFirst({
      where: and(eq(tiers.id, data.minTierId), eq(tiers.creatorId, creator.id)),
    });
    if (!tier) return { fieldErrors: { minTierId: ["Vyber platnou úroveň"] } };
    minTierId = tier.id;
  }

  let publishedAt = new Date();
  if (data.publishAt) {
    const d = new Date(data.publishAt);
    if (Number.isNaN(d.getTime())) return { fieldErrors: { publishAt: ["Neplatné datum"] } };
    publishedAt = d;
  }

  const type = data.videoUrl ? "video" : images.length ? "image" : "text";
  const values = {
    title: data.title,
    body: data.body,
    images,
    videoUrl: data.videoUrl,
    type,
    access: data.access,
    minTierId,
    isPinned: data.isPinned === "on",
    updatedAt: new Date(),
  } as const;

  let postId: string;
  let isNew = false;
  if (data.id) {
    const post = await db.query.posts.findFirst({
      where: and(eq(posts.id, data.id), eq(posts.creatorId, creator.id)),
    });
    if (!post) return { error: "Příspěvek nebyl nalezen" };
    const wasScheduled = post.publishedAt > new Date();
    await db
      .update(posts)
      .set({ ...values, ...(data.publishAt || wasScheduled ? { publishedAt } : {}) })
      .where(eq(posts.id, post.id));
    postId = post.id;
  } else {
    const [row] = await db
      .insert(posts)
      .values({ ...values, creatorId: creator.id, publishedAt })
      .returning({ id: posts.id });
    postId = row!.id;
    isNew = true;
  }

  if (isNew && publishedAt <= new Date()) {
    const members = await db
      .select({ userId: memberships.userId })
      .from(memberships)
      .where(and(eq(memberships.creatorId, creator.id), eq(memberships.status, "active")));
    await notifyMany(
      members.map((m) => m.userId),
      {
        type: "new_post",
        actorId: creator.userId,
        title: `${creator.name} přidal(a) nový příspěvek`,
        body: data.title,
        href: `/posts/${postId}`,
      },
    );
  }

  revalidatePath("/", "layout");
  redirect(`/studio/posts?saved=1`);
}

export async function deletePostAction(postId: string) {
  const { creator } = await requireCreator();
  await db.delete(posts).where(and(eq(posts.id, postId), eq(posts.creatorId, creator.id)));
  revalidatePath("/", "layout");
}

export async function togglePinAction(postId: string) {
  const { creator } = await requireCreator();
  const post = await db.query.posts.findFirst({
    where: and(eq(posts.id, postId), eq(posts.creatorId, creator.id)),
  });
  if (!post) return;
  await db.update(posts).set({ isPinned: !post.isPinned }).where(eq(posts.id, post.id));
  revalidatePath("/", "layout");
}
