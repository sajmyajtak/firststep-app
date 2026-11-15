"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { messages, users } from "@/lib/db/schema";
import { canMessage } from "@/lib/messaging";
import { notify } from "@/lib/notify";
import type { FormState } from "./types";

const schema = z.object({
  recipientId: z.string().min(1),
  body: z.string().trim().min(1, "Zpráva nesmí být prázdná").max(4000, "Zpráva je příliš dlouhá"),
});

export async function sendMessageAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("/messages");
  const parsed = schema.safeParse({
    recipientId: formData.get("recipientId"),
    body: formData.get("body"),
  });
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  const recipient = await db.query.users.findFirst({ where: eq(users.id, parsed.data.recipientId) });
  if (!recipient) return { error: "Příjemce neexistuje" };
  if (!(await canMessage(user.id, recipient.id))) {
    return { error: "Psát si můžeš jen s tvůrci, které podporuješ, nebo se svými členy." };
  }
  await db.insert(messages).values({ senderId: user.id, recipientId: recipient.id, body: parsed.data.body });

  // only notify on the first unread message so the bell doesn't spam
  const unreadCount = await db.$count(
    messages,
    and(eq(messages.senderId, user.id), eq(messages.recipientId, recipient.id), isNull(messages.readAt)),
  );
  if (unreadCount === 1) {
    await notify(recipient.id, {
      type: "new_message",
      actorId: user.id,
      title: `Nová zpráva od ${user.name}`,
      body: parsed.data.body.slice(0, 140),
      href: `/messages/${user.id}`,
    });
  }
  revalidatePath(`/messages/${recipient.id}`);
  revalidatePath("/messages");
  return { success: "ok", ts: Date.now() };
}
