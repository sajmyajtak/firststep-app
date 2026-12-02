import { and, eq, inArray, sql } from "drizzle-orm";
import { DAILY_BONUS_SCHEDULE, MIN_PAYOUT, REFERRAL_BONUS, WALLET_ACTIVATION_BONUS } from "./constants";
import { db } from "./db";
import { claims, payouts, transactions, users } from "./db/schema";
import { formatMoney, pragueDate } from "./format";
import { notify } from "./notify";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export async function getBalance(userId: string, tx: Tx | typeof db = db) {
  const [row] = await tx
    .select({ sum: sql<number>`coalesce(sum(${transactions.amount}), 0)`.mapWith(Number) })
    .from(transactions)
    .where(eq(transactions.userId, userId));
  return row?.sum ?? 0;
}

export async function getWalletSummary(userId: string) {
  const [[ledger], [pending], [paid]] = await Promise.all([
    db
      .select({
        balance: sql<number>`coalesce(sum(${transactions.amount}), 0)`.mapWith(Number),
        earned: sql<number>`coalesce(sum(case when ${transactions.type} in ('reward','referral','daily','activation','adjustment') and ${transactions.amount} > 0 then ${transactions.amount} else 0 end), 0)`.mapWith(
          Number,
        ),
      })
      .from(transactions)
      .where(eq(transactions.userId, userId)),
    db
      .select({
        sum: sql<number>`coalesce(sum(${claims.reward}), 0)`.mapWith(Number),
        count: sql<number>`count(*)`.mapWith(Number),
      })
      .from(claims)
      .where(and(eq(claims.userId, userId), eq(claims.status, "submitted"))),
    db
      .select({ sum: sql<number>`coalesce(sum(${payouts.amount}), 0)`.mapWith(Number) })
      .from(payouts)
      .where(and(eq(payouts.userId, userId), eq(payouts.status, "paid"))),
  ]);
  return {
    balance: ledger?.balance ?? 0,
    earned: ledger?.earned ?? 0,
    pending: pending?.sum ?? 0,
    pendingCount: pending?.count ?? 0,
    paidOut: paid?.sum ?? 0,
  };
}

/* ------------------------------------------------------------------ */
/* Claims                                                               */
/* ------------------------------------------------------------------ */

/** Approves a claim and credits the reward. Idempotent. */
export async function approveClaim(claimId: string, adminNote?: string | null) {
  const claim = await db.query.claims.findFirst({
    where: eq(claims.id, claimId),
    with: { offer: { with: { partner: true } } },
  });
  if (!claim) return { error: "Výzva nenalezena" };
  if (claim.status === "approved") return { ok: true, already: true };

  await db.transaction(async (tx) => {
    await tx
      .update(claims)
      .set({
        status: "approved",
        decidedAt: new Date(),
        adminNote: adminNote ?? null,
        submittedAt: claim.submittedAt ?? new Date(),
      })
      .where(eq(claims.id, claim.id));
    if (claim.reward <= 0) return; // the service pays its own bonus; nothing from us
    await tx
      .insert(transactions)
      .values({
        userId: claim.userId,
        type: "reward",
        amount: claim.reward,
        description: `${claim.offer.partner.name}: ${claim.offer.title}`,
        claimId: claim.id,
      })
      .onConflictDoNothing();
  });

  await notify(claim.userId, {
    type: "claim_approved",
    title:
      claim.reward > 0
        ? `Bonus ${formatMoney(claim.reward)} od nás je ve tvé peněžence 🎉`
        : `Registrace „${claim.offer.title}“ je potvrzená 🎉`,
    body:
      claim.offer.serviceBonus > 0
        ? `Bonus od služby (${formatMoney(claim.offer.serviceBonus)}) ti pošle přímo ${claim.offer.partner.name}.`
        : `Výzva „${claim.offer.title}“ byla ověřena.`,
    href: claim.reward > 0 ? "/penezenka" : `/nabidky/${claim.offer.slug}`,
  });
  await payReferralBonus(claim.userId);
  return { ok: true };
}

export async function rejectClaim(claimId: string, reason: string) {
  const claim = await db.query.claims.findFirst({
    where: eq(claims.id, claimId),
    with: { offer: true },
  });
  if (!claim) return { error: "Výzva nenalezena" };
  if (claim.status === "approved") return { error: "Schválenou výzvu už nelze zamítnout" };
  await db
    .update(claims)
    .set({ status: "rejected", decidedAt: new Date(), adminNote: reason })
    .where(eq(claims.id, claim.id));
  await notify(claim.userId, {
    type: "claim_rejected",
    title: `Výzvu „${claim.offer.title}“ se nepodařilo ověřit`,
    body: reason,
    href: `/nabidky/${claim.offer.slug}`,
  });
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Referrals                                                            */
/* ------------------------------------------------------------------ */

/**
 * Pays the referral bonus to both friends once the invited user has their
 * first approved claim. Guarded by `referralBonusPaid` so it pays only once.
 */
export async function payReferralBonus(userId: string) {
  if (REFERRAL_BONUS <= 0) return;
  const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
  if (!user?.referredById || user.referralBonusPaid) return;
  const inviter = await db.query.users.findFirst({ where: eq(users.id, user.referredById) });

  const updated = await db
    .update(users)
    .set({ referralBonusPaid: true })
    .where(and(eq(users.id, user.id), eq(users.referralBonusPaid, false)))
    .returning({ id: users.id });
  if (updated.length === 0) return; // someone else paid it concurrently

  await db.insert(transactions).values([
    { userId: user.id, type: "referral", amount: REFERRAL_BONUS, description: "Bonus za registraci přes pozvánku" },
    ...(inviter
      ? [
          {
            userId: inviter.id,
            type: "referral" as const,
            amount: REFERRAL_BONUS,
            description: `Bonus za pozvání: ${user.name}`,
          },
        ]
      : []),
  ]);
  await notify(user.id, {
    type: "referral_bonus",
    title: `Bonus ${formatMoney(REFERRAL_BONUS)} za pozvánku je tvůj`,
    body: "Díky za splnění první výzvy!",
    href: "/penezenka",
  });
  if (inviter) {
    await notify(inviter.id, {
      type: "referral_bonus",
      title: `${user.name} splnil(a) první výzvu — máš ${formatMoney(REFERRAL_BONUS)}`,
      body: "Odměna za pozvání je v peněžence.",
      href: "/pozvi-pratele",
    });
  }
}

/* ------------------------------------------------------------------ */
/* Payouts                                                              */
/* ------------------------------------------------------------------ */

export async function requestPayout(userId: string, data: { amount: number; account: string; name: string }) {
  if (data.amount < MIN_PAYOUT) return { error: `Minimální výběr je ${formatMoney(MIN_PAYOUT)}` };
  return db.transaction(async (tx) => {
    const open = await tx
      .select({ id: payouts.id })
      .from(payouts)
      .where(and(eq(payouts.userId, userId), eq(payouts.status, "requested")))
      .limit(1);
    if (open.length) return { error: "Už máš jeden výběr ve zpracování. Počkej, až ho vyřídíme." };
    const balance = await getBalance(userId, tx);
    if (data.amount > balance) return { error: "Na výběr nemáš dost peněz" };
    const [payout] = await tx
      .insert(payouts)
      .values({ userId, amount: data.amount, account: data.account, accountName: data.name })
      .returning({ id: payouts.id });
    await tx.insert(transactions).values({
      userId,
      type: "payout",
      amount: -data.amount,
      description: `Výběr na účet ${data.account}`,
      payoutId: payout!.id,
    });
    return { ok: true as const };
  });
}

export async function markPayoutPaid(payoutId: string) {
  const [payout] = await db
    .update(payouts)
    .set({ status: "paid", processedAt: new Date() })
    .where(and(eq(payouts.id, payoutId), eq(payouts.status, "requested")))
    .returning();
  if (!payout) return { error: "Výběr už byl zpracován" };
  await notify(payout.userId, {
    type: "payout_paid",
    title: `Poslali jsme ti ${formatMoney(payout.amount)} 💸`,
    body: `Peníze dorazí na účet ${payout.account} obvykle do 1–2 pracovních dnů.`,
    href: "/penezenka",
  });
  return { ok: true };
}

export async function rejectPayout(payoutId: string, reason: string) {
  const payout = await db.transaction(async (tx) => {
    const [row] = await tx
      .update(payouts)
      .set({ status: "rejected", processedAt: new Date(), adminNote: reason })
      .where(and(eq(payouts.id, payoutId), eq(payouts.status, "requested")))
      .returning();
    if (!row) return null;
    await tx.insert(transactions).values({
      userId: row.userId,
      type: "payout_refund",
      amount: row.amount,
      description: "Vrácení zamítnutého výběru",
      payoutId: row.id,
    });
    return row;
  });
  if (!payout) return { error: "Výběr už byl zpracován" };
  // notify outside the transaction: a second connection would wait on the write lock
  await notify(payout.userId, {
    type: "payout_rejected",
    title: "Výběr se nepodařilo provést",
    body: `${reason} Peníze jsme ti vrátili do peněženky.`,
    href: "/penezenka",
  });
  return { ok: true as const };
}

/* ------------------------------------------------------------------ */
/* Daily bonus                                                          */
/* ------------------------------------------------------------------ */

export function dailyState(user: { dailyStreak: number; lastDailyDate: string | null }) {
  const today = pragueDate();
  const yesterday = pragueDate(new Date(Date.now() - 86_400_000));
  const claimedToday = user.lastDailyDate === today;
  const continues = user.lastDailyDate === yesterday;
  // streak shown to the user: what it is now / what it becomes after claiming
  const currentStreak = claimedToday || continues ? user.dailyStreak : 0;
  const nextStreak = claimedToday ? user.dailyStreak : continues ? user.dailyStreak + 1 : 1;
  const nextAmount = DAILY_BONUS_SCHEDULE[(nextStreak - 1) % DAILY_BONUS_SCHEDULE.length]!;
  return { claimedToday, currentStreak, nextStreak, nextAmount };
}

export async function claimDailyBonus(userId: string) {
  const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
  if (!user) return { error: "Uživatel nenalezen" };
  const state = dailyState(user);
  if (state.claimedToday) return { error: "Dnešní bonus už máš vyzvednutý. Zítra zase!" };
  const today = pragueDate();

  return db.transaction(async (tx) => {
    // conditional update prevents double-claiming from parallel requests
    const updated = await tx
      .update(users)
      .set({ lastDailyDate: today, dailyStreak: state.nextStreak })
      .where(
        and(
          eq(users.id, userId),
          sql`(${users.lastDailyDate} is null or ${users.lastDailyDate} != ${today})`,
        ),
      )
      .returning({ id: users.id });
    if (updated.length === 0) return { error: "Dnešní bonus už máš vyzvednutý." };
    await tx.insert(transactions).values({
      userId,
      type: "daily",
      amount: state.nextAmount,
      description: `Denní bonus — ${state.nextStreak}. den v řadě`,
    });
    return { ok: true as const, amount: state.nextAmount, streak: state.nextStreak };
  });
}

/* ------------------------------------------------------------------ */
/* Admin helpers                                                        */
/* ------------------------------------------------------------------ */

export async function getBalances(userIds: string[]) {
  const map = new Map<string, number>();
  if (userIds.length === 0) return map;
  const rows = await db
    .select({ userId: transactions.userId, sum: sql<number>`sum(${transactions.amount})`.mapWith(Number) })
    .from(transactions)
    .where(inArray(transactions.userId, userIds))
    .groupBy(transactions.userId);
  for (const r of rows) map.set(r.userId, r.sum);
  return map;
}


/* ------------------------------------------------------------------ */
/* Wallet activation                                                    */
/* ------------------------------------------------------------------ */

/**
 * Activates the wallet by saving the payout account. The first activation
 * credits a one-time bonus; later calls only update the account.
 */
export async function activateWallet(userId: string, account: string, name: string) {
  const activated = await db
    .update(users)
    .set({ payoutAccount: account, payoutName: name, walletActivatedAt: new Date() })
    .where(and(eq(users.id, userId), sql`${users.walletActivatedAt} is null`))
    .returning({ id: users.id });
  if (activated.length === 0) {
    await db.update(users).set({ payoutAccount: account, payoutName: name }).where(eq(users.id, userId));
    return { ok: true as const, bonus: 0 };
  }
  if (WALLET_ACTIVATION_BONUS > 0) {
    await db.insert(transactions).values({
      userId,
      type: "activation",
      amount: WALLET_ACTIVATION_BONUS,
      description: "Bonus za aktivaci peněženky",
    });
    await notify(userId, {
      type: "referral_bonus",
      title: `Peněženka je aktivní — posílám ti ${formatMoney(WALLET_ACTIVATION_BONUS)} 🎉`,
      body: "Odměny si teď můžeš vybírat na svůj účet.",
      href: "/penezenka",
    });
  }
  return { ok: true as const, bonus: WALLET_ACTIVATION_BONUS };
}
