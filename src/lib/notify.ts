import { db } from "./db";
import { notifications, type NotificationType } from "./db/schema";

export async function notify(
  userId: string,
  data: {
    type: NotificationType;
    title: string;
    body?: string | null;
    href?: string | null;
    actorId?: string | null;
  },
) {
  if (data.actorId && data.actorId === userId) return; // never notify yourself
  await db.insert(notifications).values({ userId, ...data });
}

export async function notifyMany(
  userIds: string[],
  data: {
    type: NotificationType;
    title: string;
    body?: string | null;
    href?: string | null;
    actorId?: string | null;
  },
) {
  const targets = userIds.filter((id) => id !== data.actorId);
  if (targets.length === 0) return;
  // batch insert in chunks to stay well under SQLite variable limits
  for (let i = 0; i < targets.length; i += 100) {
    await db
      .insert(notifications)
      .values(targets.slice(i, i + 100).map((userId) => ({ userId, ...data })));
  }
}
