import { relations } from "drizzle-orm";
import {
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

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

export const users = sqliteTable("users", {
  id: id(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name").notNull(),
  avatarUrl: text("avatar_url"),
  bio: text("bio"),
  createdAt: createdAt(),
});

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
/* Creators & tiers                                                    */
/* ------------------------------------------------------------------ */

export type CreatorLinks = { label: string; url: string }[];

export const creators = sqliteTable("creators", {
  id: id(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  headline: text("headline").notNull(),
  about: text("about").notNull().default(""),
  category: text("category").notNull(),
  avatarUrl: text("avatar_url"),
  coverUrl: text("cover_url"),
  accentColor: text("accent_color").notNull().default("#7c5cff"),
  links: text("links", { mode: "json" }).$type<CreatorLinks>().notNull().default([]),
  isPublished: integer("is_published", { mode: "boolean" }).notNull().default(true),
  createdAt: createdAt(),
});

export const tiers = sqliteTable(
  "tiers",
  {
    id: id(),
    creatorId: text("creator_id")
      .notNull()
      .references(() => creators.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    // amount in minor units (haléře), 14900 = 149 Kč
    price: integer("price").notNull(),
    description: text("description").notNull().default(""),
    benefits: text("benefits", { mode: "json" }).$type<string[]>().notNull().default([]),
    imageUrl: text("image_url"),
    maxMembers: integer("max_members"),
    position: integer("position").notNull().default(0),
    isArchived: integer("is_archived", { mode: "boolean" }).notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [index("tiers_creator_idx").on(t.creatorId)],
);

/* ------------------------------------------------------------------ */
/* Memberships & payments                                              */
/* ------------------------------------------------------------------ */

export type MembershipStatus = "active" | "canceled" | "past_due";

export const memberships = sqliteTable(
  "memberships",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    creatorId: text("creator_id")
      .notNull()
      .references(() => creators.id, { onDelete: "cascade" }),
    // null = free membership (follower)
    tierId: text("tier_id").references(() => tiers.id, { onDelete: "set null" }),
    status: text("status").$type<MembershipStatus>().notNull().default("active"),
    cancelAtPeriodEnd: integer("cancel_at_period_end", { mode: "boolean" })
      .notNull()
      .default(false),
    currentPeriodEnd: integer("current_period_end", { mode: "timestamp_ms" }),
    provider: text("provider").$type<"demo" | "stripe">(),
    stripeSubscriptionId: text("stripe_subscription_id"),
    createdAt: createdAt(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [
    uniqueIndex("memberships_user_creator_uq").on(t.userId, t.creatorId),
    index("memberships_creator_idx").on(t.creatorId),
    index("memberships_stripe_idx").on(t.stripeSubscriptionId),
  ],
);

export const payments = sqliteTable(
  "payments",
  {
    id: id(),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
    creatorId: text("creator_id")
      .notNull()
      .references(() => creators.id, { onDelete: "cascade" }),
    membershipId: text("membership_id").references(() => memberships.id, {
      onDelete: "set null",
    }),
    tierId: text("tier_id").references(() => tiers.id, { onDelete: "set null" }),
    amount: integer("amount").notNull(),
    fee: integer("fee").notNull().default(0),
    status: text("status").$type<"succeeded" | "refunded">().notNull().default("succeeded"),
    provider: text("provider").$type<"demo" | "stripe">().notNull().default("demo"),
    externalId: text("external_id"),
    createdAt: createdAt(),
  },
  (t) => [
    index("payments_creator_idx").on(t.creatorId, t.createdAt),
    uniqueIndex("payments_external_uq").on(t.externalId),
  ],
);

/* ------------------------------------------------------------------ */
/* Posts & engagement                                                  */
/* ------------------------------------------------------------------ */

export type PostAccess = "public" | "members" | "paid";
export type PostType = "text" | "image" | "video";

export const posts = sqliteTable(
  "posts",
  {
    id: id(),
    creatorId: text("creator_id")
      .notNull()
      .references(() => creators.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    body: text("body").notNull().default(""),
    type: text("type").$type<PostType>().notNull().default("text"),
    images: text("images", { mode: "json" }).$type<string[]>().notNull().default([]),
    videoUrl: text("video_url"),
    access: text("access").$type<PostAccess>().notNull().default("public"),
    // for access = "paid": lowest tier that unlocks the post (null = any paid tier)
    minTierId: text("min_tier_id").references(() => tiers.id, { onDelete: "set null" }),
    isPinned: integer("is_pinned", { mode: "boolean" }).notNull().default(false),
    publishedAt: integer("published_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
    createdAt: createdAt(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [index("posts_creator_idx").on(t.creatorId, t.publishedAt)],
);

export const postLikes = sqliteTable(
  "post_likes",
  {
    postId: text("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.postId, t.userId] })],
);

export const comments = sqliteTable(
  "comments",
  {
    id: id(),
    postId: text("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("comments_post_idx").on(t.postId, t.createdAt)],
);

/* ------------------------------------------------------------------ */
/* Notifications & messages                                            */
/* ------------------------------------------------------------------ */

export type NotificationType =
  | "new_member"
  | "new_post"
  | "new_comment"
  | "new_like"
  | "membership_canceled"
  | "new_message";

export const notifications = sqliteTable(
  "notifications",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    actorId: text("actor_id").references(() => users.id, { onDelete: "set null" }),
    type: text("type").$type<NotificationType>().notNull(),
    title: text("title").notNull(),
    body: text("body"),
    href: text("href"),
    isRead: integer("is_read", { mode: "boolean" }).notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [index("notifications_user_idx").on(t.userId, t.createdAt)],
);

export const messages = sqliteTable(
  "messages",
  {
    id: id(),
    senderId: text("sender_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    recipientId: text("recipient_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    readAt: integer("read_at", { mode: "timestamp_ms" }),
    createdAt: createdAt(),
  },
  (t) => [
    index("messages_sender_idx").on(t.senderId, t.createdAt),
    index("messages_recipient_idx").on(t.recipientId, t.createdAt),
  ],
);

/* ------------------------------------------------------------------ */
/* Relations                                                           */
/* ------------------------------------------------------------------ */

export const usersRelations = relations(users, ({ one, many }) => ({
  creator: one(creators, { fields: [users.id], references: [creators.userId] }),
  memberships: many(memberships),
}));

export const creatorsRelations = relations(creators, ({ one, many }) => ({
  user: one(users, { fields: [creators.userId], references: [users.id] }),
  tiers: many(tiers),
  posts: many(posts),
  memberships: many(memberships),
}));

export const tiersRelations = relations(tiers, ({ one, many }) => ({
  creator: one(creators, { fields: [tiers.creatorId], references: [creators.id] }),
  memberships: many(memberships),
}));

export const membershipsRelations = relations(memberships, ({ one }) => ({
  user: one(users, { fields: [memberships.userId], references: [users.id] }),
  creator: one(creators, { fields: [memberships.creatorId], references: [creators.id] }),
  tier: one(tiers, { fields: [memberships.tierId], references: [tiers.id] }),
}));

export const postsRelations = relations(posts, ({ one, many }) => ({
  creator: one(creators, { fields: [posts.creatorId], references: [creators.id] }),
  minTier: one(tiers, { fields: [posts.minTierId], references: [tiers.id] }),
  likes: many(postLikes),
  comments: many(comments),
}));

export const postLikesRelations = relations(postLikes, ({ one }) => ({
  post: one(posts, { fields: [postLikes.postId], references: [posts.id] }),
  user: one(users, { fields: [postLikes.userId], references: [users.id] }),
}));

export const commentsRelations = relations(comments, ({ one }) => ({
  post: one(posts, { fields: [comments.postId], references: [posts.id] }),
  user: one(users, { fields: [comments.userId], references: [users.id] }),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  user: one(users, { fields: [payments.userId], references: [users.id] }),
  creator: one(creators, { fields: [payments.creatorId], references: [creators.id] }),
  tier: one(tiers, { fields: [payments.tierId], references: [tiers.id] }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, { fields: [notifications.userId], references: [users.id] }),
  actor: one(users, { fields: [notifications.actorId], references: [users.id] }),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  sender: one(users, { fields: [messages.senderId], references: [users.id] }),
  recipient: one(users, { fields: [messages.recipientId], references: [users.id] }),
}));

export type User = typeof users.$inferSelect;
export type Creator = typeof creators.$inferSelect;
export type Tier = typeof tiers.$inferSelect;
export type Membership = typeof memberships.$inferSelect;
export type Post = typeof posts.$inferSelect;
export type Comment = typeof comments.$inferSelect;
export type Payment = typeof payments.$inferSelect;
export type Notification = typeof notifications.$inferSelect;
export type Message = typeof messages.$inferSelect;
