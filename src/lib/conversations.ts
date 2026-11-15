import "server-only";
import { and, desc, eq, inArray, isNull, or } from "drizzle-orm";
import { db } from "./db";
import { messages, users } from "./db/schema";

export type Conversation = {
  user: { id: string; name: string; avatarUrl: string | null };
  lastMessage: string;
  lastAt: Date;
  lastFromMe: boolean;
  unread: number;
};

export async function getConversations(userId: string): Promise<Conversation[]> {
  const rows = await db
    .select()
    .from(messages)
    .where(or(eq(messages.senderId, userId), eq(messages.recipientId, userId)))
    .orderBy(desc(messages.createdAt))
    .limit(1000);

  const map = new Map<string, Omit<Conversation, "user"> & { otherId: string }>();
  for (const m of rows) {
    const otherId = m.senderId === userId ? m.recipientId : m.senderId;
    let c = map.get(otherId);
    if (!c) {
      c = { otherId, lastMessage: m.body, lastAt: m.createdAt, lastFromMe: m.senderId === userId, unread: 0 };
      map.set(otherId, c);
    }
    if (m.recipientId === userId && !m.readAt) c.unread++;
  }
  if (map.size === 0) return [];
  const people = await db
    .select({ id: users.id, name: users.name, avatarUrl: users.avatarUrl })
    .from(users)
    .where(inArray(users.id, [...map.keys()]));
  const byId = new Map(people.map((p) => [p.id, p]));
  return [...map.values()]
    .filter((c) => byId.has(c.otherId))
    .map(({ otherId, ...c }) => ({ ...c, user: byId.get(otherId)! }));
}

export async function getThread(userId: string, otherId: string) {
  const rows = await db
    .select()
    .from(messages)
    .where(
      or(
        and(eq(messages.senderId, userId), eq(messages.recipientId, otherId)),
        and(eq(messages.senderId, otherId), eq(messages.recipientId, userId)),
      ),
    )
    .orderBy(desc(messages.createdAt))
    .limit(300);
  await db
    .update(messages)
    .set({ readAt: new Date() })
    .where(and(eq(messages.senderId, otherId), eq(messages.recipientId, userId), isNull(messages.readAt)));
  return rows.reverse();
}
