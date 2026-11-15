import { db } from "./db";
import { notifications, type NotificationType } from "./db/schema";

export async function notify(
  userId: string,
  data: { type: NotificationType; title: string; body?: string | null; href?: string | null },
) {
  await db.insert(notifications).values({ userId, ...data });
}
