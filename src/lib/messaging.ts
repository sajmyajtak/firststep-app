import "server-only";
import { and, eq, or } from "drizzle-orm";
import { db } from "./db";
import { creators, memberships, messages } from "./db/schema";

/** Messaging is allowed between a creator and their members, or within an existing thread. */
export async function canMessage(senderId: string, recipientId: string) {
  if (senderId === recipientId) return false;
  const prior = await db.query.messages.findFirst({
    where: or(
      and(eq(messages.senderId, recipientId), eq(messages.recipientId, senderId)),
      and(eq(messages.senderId, senderId), eq(messages.recipientId, recipientId)),
    ),
  });
  if (prior) return true;
  const [recipientCreator, senderCreator] = await Promise.all([
    db.query.creators.findFirst({ where: eq(creators.userId, recipientId) }),
    db.query.creators.findFirst({ where: eq(creators.userId, senderId) }),
  ]);
  if (recipientCreator) {
    const m = await db.query.memberships.findFirst({
      where: and(
        eq(memberships.userId, senderId),
        eq(memberships.creatorId, recipientCreator.id),
        eq(memberships.status, "active"),
      ),
    });
    if (m) return true;
  }
  if (senderCreator) {
    const m = await db.query.memberships.findFirst({
      where: and(
        eq(memberships.userId, recipientId),
        eq(memberships.creatorId, senderCreator.id),
        eq(memberships.status, "active"),
      ),
    });
    if (m) return true;
  }
  return false;
}

