"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { claims, offerDismissals, offers } from "@/lib/db/schema";
import type { FormState } from "./types";

const submitSchema = z.object({
  offerId: z.string().min(1),
  note: z.string().trim().max(1000, "Maximálně 1000 znaků").optional(),
  proofUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || v.startsWith("/api/files/"), "Neplatný soubor"),
});

/** User reports that they fulfilled the offer conditions. */
export async function submitClaimAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Nejdřív se přihlas" };
  const parsed = submitSchema.safeParse({
    offerId: formData.get("offerId"),
    note: formData.get("note") ?? undefined,
    proofUrl: formData.get("proofUrl") ?? undefined,
  });
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  const { offerId, note, proofUrl } = parsed.data;

  const offer = await db.query.offers.findFirst({ where: eq(offers.id, offerId) });
  if (!offer) return { error: "Nabídka neexistuje" };
  const claim = await db.query.claims.findFirst({
    where: and(eq(claims.userId, user.id), eq(claims.offerId, offerId)),
  });
  if (!claim) return { error: "Nejdřív klikni na „Začít“ a splň podmínky u partnera." };
  if (claim.status === "approved") return { error: "Tahle výzva už je schválená." };
  if (claim.status === "submitted") return { error: "Výzvu už ověřujeme." };
  if (offer.requiresProof && !proofUrl) {
    return { fieldErrors: { proofUrl: ["Nahraj prosím snímek obrazovky jako potvrzení"] } };
  }

  await db
    .update(claims)
    .set({
      status: "submitted",
      submittedAt: new Date(),
      note: note || null,
      proofUrl,
      adminNote: null,
      decidedAt: null,
    })
    .where(eq(claims.id, claim.id));
  revalidatePath("/", "layout");
  return { success: "Odesláno ke kontrole. Dáme ti vědět, jakmile partner splnění potvrdí.", ts: Date.now() };
}

/** Removes a claim that hasn't been submitted yet (user changed their mind). */
export async function cancelClaimAction(offerId: string) {
  const user = await getCurrentUser();
  if (!user) return { error: "auth" };
  await db
    .delete(claims)
    .where(and(eq(claims.userId, user.id), eq(claims.offerId, offerId), eq(claims.status, "started")));
  revalidatePath("/", "layout");
  return { ok: true };
}

/** "Nezajímá mě": hides the offer from the user's overview. */
export async function dismissOfferAction(offerId: string) {
  const user = await getCurrentUser();
  if (!user) return { error: "auth" };
  await db.insert(offerDismissals).values({ userId: user.id, offerId }).onConflictDoNothing();
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function restoreDismissedAction() {
  const user = await getCurrentUser();
  if (!user) return { error: "auth" };
  await db.delete(offerDismissals).where(eq(offerDismissals.userId, user.id));
  revalidatePath("/", "layout");
  return { ok: true };
}
