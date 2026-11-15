import "server-only";
import { and, eq } from "drizzle-orm";
import Stripe from "stripe";
import { db } from "./db";
import { creators, memberships, payments, tiers, type Creator, type Tier } from "./db/schema";
import { formatPrice } from "./format";
import { notify } from "./notify";

export const PLATFORM_FEE_PERCENT = Number(process.env.PLATFORM_FEE_PERCENT ?? 8);

export function platformFee(amount: number) {
  return Math.round((amount * PLATFORM_FEE_PERCENT) / 100);
}

export function appUrl() {
  return (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

export function isStripeEnabled() {
  return !!process.env.STRIPE_SECRET_KEY;
}

let stripeClient: Stripe | null = null;
export function getStripe() {
  if (!process.env.STRIPE_SECRET_KEY) throw new Error("Stripe není nakonfigurovaný");
  stripeClient ??= new Stripe(process.env.STRIPE_SECRET_KEY);
  return stripeClient;
}

export function addMonths(date: Date, months: number) {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d;
}

/* ------------------------------------------------------------------ */
/* Membership lifecycle (shared by demo + Stripe)                      */
/* ------------------------------------------------------------------ */

export async function recordPayment(data: {
  userId: string;
  creatorId: string;
  membershipId: string;
  tierId: string;
  amount: number;
  provider: "demo" | "stripe";
  externalId?: string | null;
  createdAt?: Date;
}) {
  if (data.externalId) {
    const existing = await db.query.payments.findFirst({
      where: eq(payments.externalId, data.externalId),
    });
    if (existing) return existing;
  }
  const [row] = await db
    .insert(payments)
    .values({ ...data, fee: platformFee(data.amount), status: "succeeded" })
    .returning();
  return row!;
}

/**
 * Activates (or switches) a paid membership for a user on a tier.
 * Used by the demo checkout and by the Stripe webhook.
 */
export async function activatePaidMembership(opts: {
  userId: string;
  tierId: string;
  provider: "demo" | "stripe";
  stripeSubscriptionId?: string | null;
  amount?: number;
  externalPaymentId?: string | null;
  periodEnd?: Date;
}) {
  const tier = await db.query.tiers.findFirst({ where: eq(tiers.id, opts.tierId) });
  if (!tier) throw new Error("Úroveň neexistuje");
  const creator = await db.query.creators.findFirst({ where: eq(creators.id, tier.creatorId) });
  if (!creator) throw new Error("Tvůrce neexistuje");

  const now = new Date();
  const periodEnd = opts.periodEnd ?? addMonths(now, 1);
  const existing = await db.query.memberships.findFirst({
    where: and(eq(memberships.userId, opts.userId), eq(memberships.creatorId, creator.id)),
  });
  const wasPaid = !!existing?.tierId && existing.status === "active";

  let membershipId: string;
  if (existing) {
    membershipId = existing.id;
    await db
      .update(memberships)
      .set({
        tierId: tier.id,
        status: "active",
        cancelAtPeriodEnd: false,
        currentPeriodEnd: periodEnd,
        provider: opts.provider,
        stripeSubscriptionId: opts.stripeSubscriptionId ?? existing.stripeSubscriptionId,
        updatedAt: now,
      })
      .where(eq(memberships.id, existing.id));
  } else {
    const [row] = await db
      .insert(memberships)
      .values({
        userId: opts.userId,
        creatorId: creator.id,
        tierId: tier.id,
        status: "active",
        currentPeriodEnd: periodEnd,
        provider: opts.provider,
        stripeSubscriptionId: opts.stripeSubscriptionId ?? null,
      })
      .returning({ id: memberships.id });
    membershipId = row!.id;
  }

  await recordPayment({
    userId: opts.userId,
    creatorId: creator.id,
    membershipId,
    tierId: tier.id,
    amount: opts.amount ?? tier.price,
    provider: opts.provider,
    externalId: opts.externalPaymentId,
  });

  await notify(creator.userId, {
    type: "new_member",
    actorId: opts.userId,
    title: wasPaid ? `Člen změnil úroveň na ${tier.name}` : `Nový člen v úrovni ${tier.name}`,
    body: `${formatPrice(tier.price)} měsíčně`,
    href: "/studio/members",
  });

  return { membershipId, creator, tier };
}

export async function joinFree(userId: string, creator: Creator) {
  const existing = await db.query.memberships.findFirst({
    where: and(eq(memberships.userId, userId), eq(memberships.creatorId, creator.id)),
  });
  if (existing) return existing;
  const [row] = await db
    .insert(memberships)
    .values({ userId, creatorId: creator.id, status: "active" })
    .returning();
  await notify(creator.userId, {
    type: "new_member",
    actorId: userId,
    title: "Nový bezplatný člen",
    body: "Někdo začal sledovat tvou tvorbu.",
    href: "/studio/members",
  });
  return row!;
}

/* ------------------------------------------------------------------ */
/* Stripe                                                               */
/* ------------------------------------------------------------------ */

export async function createStripeCheckout(opts: {
  user: { id: string; email: string };
  tier: Tier;
  creator: Creator;
}) {
  const stripe = getStripe();
  const { user, tier, creator } = opts;
  const metadata = { userId: user.id, tierId: tier.id, creatorId: creator.id };
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer_email: user.email,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "czk",
          unit_amount: tier.price,
          recurring: { interval: "month" },
          product_data: { name: `${creator.name} — ${tier.name}` },
        },
      },
    ],
    metadata,
    subscription_data: { metadata },
    success_url: `${appUrl()}/${creator.slug}?welcome=1`,
    cancel_url: `${appUrl()}/checkout/${tier.id}?canceled=1`,
  });
  if (!session.url) throw new Error("Stripe nevrátil URL pro platbu");
  return session.url;
}

function subscriptionPeriodEnd(sub: Stripe.Subscription): Date | undefined {
  const item = sub.items?.data?.[0];
  const ts = item?.current_period_end;
  return ts ? new Date(ts * 1000) : undefined;
}

export async function handleStripeEvent(event: Stripe.Event) {
  const stripe = getStripe();
  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object;
      if (session.mode !== "subscription" || !session.subscription) break;
      const { userId, tierId } = session.metadata ?? {};
      if (!userId || !tierId) break;
      const subId =
        typeof session.subscription === "string" ? session.subscription : session.subscription.id;
      const sub = await stripe.subscriptions.retrieve(subId);
      await activatePaidMembership({
        userId,
        tierId,
        provider: "stripe",
        stripeSubscriptionId: subId,
        amount: session.amount_total ?? undefined,
        externalPaymentId:
          typeof session.invoice === "string" ? session.invoice : (session.invoice?.id ?? session.id),
        periodEnd: subscriptionPeriodEnd(sub),
      });
      break;
    }
    case "invoice.paid": {
      const invoice = event.data.object;
      if (invoice.billing_reason !== "subscription_cycle") break;
      const subRef = invoice.parent?.subscription_details?.subscription;
      const subId = typeof subRef === "string" ? subRef : subRef?.id;
      if (!subId) break;
      const m = await db.query.memberships.findFirst({
        where: eq(memberships.stripeSubscriptionId, subId),
      });
      if (!m || !m.tierId) break;
      const sub = await stripe.subscriptions.retrieve(subId);
      await db
        .update(memberships)
        .set({ currentPeriodEnd: subscriptionPeriodEnd(sub), status: "active", updatedAt: new Date() })
        .where(eq(memberships.id, m.id));
      await recordPayment({
        userId: m.userId,
        creatorId: m.creatorId,
        membershipId: m.id,
        tierId: m.tierId,
        amount: invoice.amount_paid,
        provider: "stripe",
        externalId: invoice.id,
      });
      break;
    }
    case "customer.subscription.updated": {
      const sub = event.data.object;
      const status = sub.status === "past_due" || sub.status === "unpaid" ? "past_due" : "active";
      await db
        .update(memberships)
        .set({
          cancelAtPeriodEnd: sub.cancel_at_period_end,
          currentPeriodEnd: subscriptionPeriodEnd(sub),
          status,
          updatedAt: new Date(),
        })
        .where(eq(memberships.stripeSubscriptionId, sub.id));
      break;
    }
    case "customer.subscription.deleted": {
      const sub = event.data.object;
      // fall back to a free membership so the fan keeps following the creator
      await db
        .update(memberships)
        .set({
          tierId: null,
          status: "active",
          cancelAtPeriodEnd: false,
          currentPeriodEnd: null,
          provider: null,
          stripeSubscriptionId: null,
          updatedAt: new Date(),
        })
        .where(eq(memberships.stripeSubscriptionId, sub.id));
      break;
    }
  }
}

/** Switch an existing Stripe subscription to a different tier price. */
export async function switchStripeTier(subscriptionId: string, tier: Tier, creator: Creator) {
  const stripe = getStripe();
  const sub = await stripe.subscriptions.retrieve(subscriptionId);
  const item = sub.items.data[0];
  if (!item) throw new Error("Předplatné nemá žádnou položku");
  const product = await stripe.products.create({ name: `${creator.name} — ${tier.name}` });
  await stripe.subscriptions.update(subscriptionId, {
    cancel_at_period_end: false,
    proration_behavior: "create_prorations",
    items: [
      {
        id: item.id,
        price_data: {
          currency: "czk",
          unit_amount: tier.price,
          recurring: { interval: "month" },
          product: product.id,
        },
      },
    ],
    metadata: { ...sub.metadata, tierId: tier.id },
  });
}

export async function setStripeCancelAtPeriodEnd(subscriptionId: string, cancel: boolean) {
  await getStripe().subscriptions.update(subscriptionId, { cancel_at_period_end: cancel });
}

/* ------------------------------------------------------------------ */
/* Demo renewals                                                        */
/* ------------------------------------------------------------------ */

/**
 * In demo mode there is no payment provider sending renewal events, so we
 * lazily renew memberships whose billing period has passed (and downgrade
 * canceled ones to free memberships).
 */
export async function processDemoRenewals(filter: { creatorId?: string; userId?: string }) {
  const now = new Date();
  const rows = await db.query.memberships.findMany({
    where: and(
      eq(memberships.provider, "demo"),
      eq(memberships.status, "active"),
      filter.creatorId ? eq(memberships.creatorId, filter.creatorId) : undefined,
      filter.userId ? eq(memberships.userId, filter.userId) : undefined,
    ),
    with: { tier: true },
  });
  for (const m of rows) {
    if (!m.tierId || !m.tier || !m.currentPeriodEnd || m.currentPeriodEnd > now) continue;
    if (m.cancelAtPeriodEnd) {
      await db
        .update(memberships)
        .set({
          tierId: null,
          cancelAtPeriodEnd: false,
          currentPeriodEnd: null,
          provider: null,
          updatedAt: now,
        })
        .where(eq(memberships.id, m.id));
      continue;
    }
    let periodEnd = m.currentPeriodEnd;
    let guard = 0;
    while (periodEnd <= now && guard++ < 24) {
      await recordPayment({
        userId: m.userId,
        creatorId: m.creatorId,
        membershipId: m.id,
        tierId: m.tierId,
        amount: m.tier.price,
        provider: "demo",
        createdAt: periodEnd,
      });
      periodEnd = addMonths(periodEnd, 1);
    }
    await db
      .update(memberships)
      .set({ currentPeriodEnd: periodEnd, updatedAt: now })
      .where(eq(memberships.id, m.id));
  }
}
