import { relations } from "drizzle-orm";
import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());

const createdAt = () =>
  integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date());

/* ------------------------------------------------------------------ */
/* Users & sessions                                                    */
/* ------------------------------------------------------------------ */

export type UserRole = "user" | "admin";

export const users = sqliteTable(
  "users",
  {
    id: id(),
    email: text("email").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    name: text("name").notNull(),
    avatarUrl: text("avatar_url"),
    role: text("role").$type<UserRole>().notNull().default("user"),
    referralCode: text("referral_code").notNull().unique(),
    referredById: text("referred_by_id"),
    referralBonusPaid: integer("referral_bonus_paid", { mode: "boolean" }).notNull().default(false),
    // payout bank account (Czech account number or IBAN)
    payoutAccount: text("payout_account"),
    payoutName: text("payout_name"),
    walletActivatedAt: integer("wallet_activated_at", { mode: "timestamp_ms" }),
    dailyStreak: integer("daily_streak").notNull().default(0),
    lastDailyDate: text("last_daily_date"),
    createdAt: createdAt(),
  },
  (t) => [index("users_referred_by_idx").on(t.referredById)],
);

export const sessions = sqliteTable(
  "sessions",
  {
    // sha256 hash of the session token stored in the cookie
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

/* ------------------------------------------------------------------ */
/* Partners & offers                                                    */
/* ------------------------------------------------------------------ */

export const partners = sqliteTable("partners", {
  id: id(),
  name: text("name").notNull(),
  color: text("color").notNull().default("#10b981"),
  logoUrl: text("logo_url"),
  website: text("website"),
  description: text("description").notNull().default(""),
  createdAt: createdAt(),
});

export type OfferDifficulty = "easy" | "medium" | "hard";

export const offers = sqliteTable(
  "offers",
  {
    id: id(),
    partnerId: text("partner_id")
      .notNull()
      .references(() => partners.id, { onDelete: "cascade" }),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    category: text("category").notNull(),
    // bonus the service itself gives a newcomer who joins via referral (haléře)
    serviceBonus: integer("service_bonus").notNull().default(0),
    // how/when the service pays it, e.g. "na účet do 30 dnů"
    serviceBonusNote: text("service_bonus_note").notNull().default(""),
    // our extra bonus on top, paid to the wallet after verification (haléře); 0 = none
    reward: integer("reward").notNull(),
    summary: text("summary").notNull(),
    description: text("description").notNull().default(""),
    steps: text("steps", { mode: "json" }).$type<string[]>().notNull().default([]),
    terms: text("terms").notNull().default(""),
    // referral / affiliate URL; "{click_id}" is replaced with the claim's tracking id
    url: text("url").notNull(),
    // referral code to type in during sign-up (optional)
    referralCode: text("referral_code"),
    // let users share their own referral codes for this program
    allowCommunityCodes: integer("allow_community_codes", { mode: "boolean" }).notNull().default(false),
    timeMinutes: integer("time_minutes").notNull().default(10),
    difficulty: text("difficulty").$type<OfferDifficulty>().notNull().default("easy"),
    // typical number of days until the partner confirms completion
    confirmDays: integer("confirm_days").notNull().default(30),
    requiresProof: integer("requires_proof", { mode: "boolean" }).notNull().default(true),
    isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
    isFeatured: integer("is_featured", { mode: "boolean" }).notNull().default(false),
    endsAt: integer("ends_at", { mode: "timestamp_ms" }),
    createdAt: createdAt(),
  },
  (t) => [index("offers_category_idx").on(t.category)],
);

/* ------------------------------------------------------------------ */
/* Claims (a user's attempt at an offer)                                */
/* ------------------------------------------------------------------ */

export type ClaimStatus = "started" | "submitted" | "approved" | "rejected";

export const claims = sqliteTable(
  "claims",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    offerId: text("offer_id")
      .notNull()
      .references(() => offers.id, { onDelete: "cascade" }),
    status: text("status").$type<ClaimStatus>().notNull().default("started"),
    // tracking id passed to the partner and returned in postbacks
    clickId: text("click_id").notNull().unique(),
    // reward snapshot at the time the claim was started
    reward: integer("reward").notNull(),
    proofUrl: text("proof_url"),
    note: text("note"),
    adminNote: text("admin_note"),
    startedAt: createdAt(),
    submittedAt: integer("submitted_at", { mode: "timestamp_ms" }),
    decidedAt: integer("decided_at", { mode: "timestamp_ms" }),
  },
  (t) => [
    uniqueIndex("claims_user_offer_uq").on(t.userId, t.offerId),
    index("claims_status_idx").on(t.status, t.submittedAt),
  ],
);

/* ------------------------------------------------------------------ */
/* Wallet ledger & payouts                                              */
/* ------------------------------------------------------------------ */

export type TransactionType = "reward" | "referral" | "daily" | "activation" | "payout" | "payout_refund" | "adjustment";

/** Append-only ledger. Balance = sum(amount). Credits are positive, debits negative. */
export const transactions = sqliteTable(
  "transactions",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").$type<TransactionType>().notNull(),
    amount: integer("amount").notNull(),
    description: text("description").notNull(),
    claimId: text("claim_id").references(() => claims.id, { onDelete: "set null" }),
    payoutId: text("payout_id"),
    createdAt: createdAt(),
  },
  (t) => [
    index("transactions_user_idx").on(t.userId, t.createdAt),
    uniqueIndex("transactions_claim_uq").on(t.claimId),
  ],
);

export type PayoutStatus = "requested" | "paid" | "rejected";

export const payouts = sqliteTable(
  "payouts",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    amount: integer("amount").notNull(),
    account: text("account").notNull(),
    accountName: text("account_name").notNull(),
    status: text("status").$type<PayoutStatus>().notNull().default("requested"),
    adminNote: text("admin_note"),
    createdAt: createdAt(),
    processedAt: integer("processed_at", { mode: "timestamp_ms" }),
  },
  (t) => [index("payouts_status_idx").on(t.status, t.createdAt)],
);

/* ------------------------------------------------------------------ */
/* Notifications                                                        */
/* ------------------------------------------------------------------ */

export type NotificationType =
  | "claim_approved"
  | "claim_rejected"
  | "payout_paid"
  | "payout_rejected"
  | "referral_bonus"
  | "insight"
  | "new_offer"
  | "code_used"
  | "welcome";

export const notifications = sqliteTable(
  "notifications",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").$type<NotificationType>().notNull(),
    title: text("title").notNull(),
    body: text("body"),
    href: text("href"),
    isRead: integer("is_read", { mode: "boolean" }).notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [index("notifications_user_idx").on(t.userId, t.createdAt)],
);

/* ------------------------------------------------------------------ */
/* Community referral codes                                             */
/* ------------------------------------------------------------------ */

export type ReferralCodeStatus = "active" | "hidden";

/** A user's own referral code/link for a program, shared with newcomers in rotation. */
export const referralCodes = sqliteTable(
  "referral_codes",
  {
    id: id(),
    offerId: text("offer_id")
      .notNull()
      .references(() => offers.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    code: text("code"),
    url: text("url"),
    status: text("status").$type<ReferralCodeStatus>().notNull().default("active"),
    reports: integer("reports").notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("referral_codes_user_offer_uq").on(t.userId, t.offerId), index("referral_codes_offer_idx").on(t.offerId, t.status)],
);

/** Which community code a newcomer was given for a program (one per user and program). */
export const referralCodeUses = sqliteTable(
  "referral_code_uses",
  {
    offerId: text("offer_id")
      .notNull()
      .references(() => offers.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    codeId: text("code_id")
      .notNull()
      .references(() => referralCodes.id, { onDelete: "cascade" }),
    reported: integer("reported", { mode: "boolean" }).notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("referral_code_uses_uq").on(t.offerId, t.userId), index("referral_code_uses_code_idx").on(t.codeId)],
);

/** Who reported which community code as not working (one report per person and code). */
export const referralCodeReports = sqliteTable(
  "referral_code_reports",
  {
    codeId: text("code_id")
      .notNull()
      .references(() => referralCodes.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("referral_code_reports_uq").on(t.codeId, t.userId), index("referral_code_reports_user_idx").on(t.userId)],
);

/** "Navrhni program": services with a referral bonus that aren't in the catalogue yet. */
export const programSuggestions = sqliteTable("program_suggestions", {
  id: id(),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  url: text("url"),
  bonus: text("bonus").notNull().default(""),
  status: text("status").$type<"new" | "added" | "declined">().notNull().default("new"),
  createdAt: createdAt(),
});

/* ------------------------------------------------------------------ */
/* Offer dismissals ("Nezajímá mě")                                     */
/* ------------------------------------------------------------------ */

export const offerDismissals = sqliteTable(
  "offer_dismissals",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    offerId: text("offer_id")
      .notNull()
      .references(() => offers.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("offer_dismissals_uq").on(t.userId, t.offerId)],
);

/* ------------------------------------------------------------------ */
/* Imported bank statement lines (for spending insights)                */
/* ------------------------------------------------------------------ */

export const bankTransactions = sqliteTable(
  "bank_transactions",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // YYYY-MM-DD
    date: text("date").notNull(),
    // minor units, negative = money out
    amount: integer("amount").notNull(),
    counterparty: text("counterparty").notNull().default(""),
    description: text("description").notNull().default(""),
    category: text("category").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("bank_tx_user_idx").on(t.userId, t.date)],
);

/* ------------------------------------------------------------------ */
/* Relations                                                            */
/* ------------------------------------------------------------------ */

export const usersRelations = relations(users, ({ many }) => ({
  claims: many(claims),
  transactions: many(transactions),
  payouts: many(payouts),
}));

export const partnersRelations = relations(partners, ({ many }) => ({
  offers: many(offers),
}));

export const offersRelations = relations(offers, ({ one, many }) => ({
  partner: one(partners, { fields: [offers.partnerId], references: [partners.id] }),
  claims: many(claims),
}));

export const claimsRelations = relations(claims, ({ one }) => ({
  user: one(users, { fields: [claims.userId], references: [users.id] }),
  offer: one(offers, { fields: [claims.offerId], references: [offers.id] }),
}));

export const referralCodesRelations = relations(referralCodes, ({ one }) => ({
  offer: one(offers, { fields: [referralCodes.offerId], references: [offers.id] }),
  user: one(users, { fields: [referralCodes.userId], references: [users.id] }),
}));

export const transactionsRelations = relations(transactions, ({ one }) => ({
  user: one(users, { fields: [transactions.userId], references: [users.id] }),
  claim: one(claims, { fields: [transactions.claimId], references: [claims.id] }),
}));

export const payoutsRelations = relations(payouts, ({ one }) => ({
  user: one(users, { fields: [payouts.userId], references: [users.id] }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, { fields: [notifications.userId], references: [users.id] }),
}));

export type User = typeof users.$inferSelect;
export type Partner = typeof partners.$inferSelect;
export type Offer = typeof offers.$inferSelect;
export type Claim = typeof claims.$inferSelect;
export type Transaction = typeof transactions.$inferSelect;
export type Payout = typeof payouts.$inferSelect;
export type Notification = typeof notifications.$inferSelect;
