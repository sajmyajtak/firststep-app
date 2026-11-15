"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { creators, memberships, tiers } from "@/lib/db/schema";
import { notify } from "@/lib/notify";
import {
  activatePaidMembership,
  createStripeCheckout,
  isStripeEnabled,
  joinFree,
  setStripeCancelAtPeriodEnd,
  switchStripeTier,
} from "@/lib/payments";

export async function joinFreeAction(creatorId: string) {
  const user = await requireUser();
  const creator = await db.query.creators.findFirst({ where: eq(creators.id, creatorId) });
  if (!creator) return { error: "Tvůrce nebyl nalezen" };
  if (creator.userId === user.id) return { error: "Nemůžeš se připojit ke své vlastní stránce" };
  await joinFree(user.id, creator);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function leaveCreatorAction(creatorId: string) {
  const user = await requireUser();
  const m = await db.query.memberships.findFirst({
    where: and(eq(memberships.userId, user.id), eq(memberships.creatorId, creatorId)),
  });
  if (!m) return { ok: true };
  if (m.tierId && !m.cancelAtPeriodEnd) {
    return { error: "Nejdřív zruš placené členství." };
  }
  await db.delete(memberships).where(eq(memberships.id, m.id));
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Starts checkout for a tier. Demo mode activates immediately. */
export async function checkoutAction(formData: FormData) {
  const tierId = String(formData.get("tierId") ?? "");
  const user = await requireUser(`/checkout/${tierId}`);
  const tier = await db.query.tiers.findFirst({ where: eq(tiers.id, tierId) });
  if (!tier || tier.isArchived) redirect("/explore");
  const creator = await db.query.creators.findFirst({ where: eq(creators.id, tier.creatorId) });
  if (!creator) redirect("/explore");
  if (creator.userId === user.id) redirect(`/${creator.slug}`);

  const existing = await db.query.memberships.findFirst({
    where: and(eq(memberships.userId, user.id), eq(memberships.creatorId, creator.id)),
  });
  if (existing?.tierId === tier.id && existing.status === "active" && !existing.cancelAtPeriodEnd) {
    redirect(`/${creator.slug}`);
  }

  if (tier.maxMembers) {
    const [{ count }] = (await db
      .select({ count: sql<number>`count(*)`.mapWith(Number) })
      .from(memberships)
      .where(and(eq(memberships.tierId, tier.id), eq(memberships.status, "active")))) as [
      { count: number },
    ];
    if (count >= tier.maxMembers) redirect(`/checkout/${tier.id}?full=1`);
  }

  if (isStripeEnabled()) {
    if (existing?.stripeSubscriptionId && existing.tierId) {
      await switchStripeTier(existing.stripeSubscriptionId, tier, creator);
      await db
        .update(memberships)
        .set({ tierId: tier.id, cancelAtPeriodEnd: false, updatedAt: new Date() })
        .where(eq(memberships.id, existing.id));
      revalidatePath("/", "layout");
      redirect(`/${creator.slug}?welcome=1`);
    }
    const url = await createStripeCheckout({ user, tier, creator });
    redirect(url);
  }

  await activatePaidMembership({ userId: user.id, tierId: tier.id, provider: "demo" });
  revalidatePath("/", "layout");
  redirect(`/${creator.slug}?welcome=1`);
}

export async function cancelMembershipAction(membershipId: string) {
  const user = await requireUser();
  const m = await db.query.memberships.findFirst({
    where: and(eq(memberships.id, membershipId), eq(memberships.userId, user.id)),
    with: { creator: true, tier: true },
  });
  if (!m || !m.tierId) return { error: "Členství nebylo nalezeno" };
  if (m.provider === "stripe" && m.stripeSubscriptionId) {
    await setStripeCancelAtPeriodEnd(m.stripeSubscriptionId, true);
  }
  await db
    .update(memberships)
    .set({ cancelAtPeriodEnd: true, updatedAt: new Date() })
    .where(eq(memberships.id, m.id));
  await notify(m.creator.userId, {
    type: "membership_canceled",
    actorId: user.id,
    title: `Člen zrušil úroveň ${m.tier?.name ?? ""}`.trim(),
    body: "Přístup mu zůstane do konce zaplaceného období.",
    href: "/studio/members",
  });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function resumeMembershipAction(membershipId: string) {
  const user = await requireUser();
  const m = await db.query.memberships.findFirst({
    where: and(eq(memberships.id, membershipId), eq(memberships.userId, user.id)),
  });
  if (!m || !m.tierId) return { error: "Členství nebylo nalezeno" };
  if (m.provider === "stripe" && m.stripeSubscriptionId) {
    await setStripeCancelAtPeriodEnd(m.stripeSubscriptionId, false);
  }
  await db
    .update(memberships)
    .set({ cancelAtPeriodEnd: false, updatedAt: new Date() })
    .where(eq(memberships.id, m.id));
  revalidatePath("/", "layout");
  return { ok: true };
}
