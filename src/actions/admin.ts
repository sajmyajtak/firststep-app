"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  adjustBalance,
  deleteOffer,
  deletePartner,
  saveOffer,
  savePartner,
  setOfferActive,
  setUserRole,
  type Result,
} from "@/lib/admin";
import { requireAdmin } from "@/lib/auth";
import { approveClaim, markPayoutPaid, rejectClaim, rejectPayout } from "@/lib/wallet";
import type { FormState } from "./types";

function toForm(res: Result): FormState {
  return res.ok
    ? { success: res.message ?? "Uloženo", ts: Date.now() }
    : res.fieldErrors
      ? { fieldErrors: res.fieldErrors }
      : { error: res.error };
}

function refresh() {
  revalidatePath("/", "layout");
}

/* Claims & payouts ------------------------------------------------- */

export async function approveClaimAction(claimId: string) {
  await requireAdmin();
  const res = await approveClaim(claimId);
  refresh();
  return res;
}

export async function rejectClaimAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const reason = String(formData.get("reason") ?? "").trim();
  if (reason.length < 3) return { fieldErrors: { reason: ["Napiš uživateli důvod zamítnutí"] } };
  const res = await rejectClaim(String(formData.get("claimId") ?? ""), reason.slice(0, 500));
  if ("error" in res && res.error) return { error: res.error };
  refresh();
  return { success: "Výzva zamítnuta", ts: Date.now() };
}

export async function markPayoutPaidAction(payoutId: string) {
  await requireAdmin();
  const res = await markPayoutPaid(payoutId);
  refresh();
  return res;
}

export async function rejectPayoutAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const reason = String(formData.get("reason") ?? "").trim();
  if (reason.length < 3) return { fieldErrors: { reason: ["Napiš důvod"] } };
  const res = await rejectPayout(String(formData.get("payoutId") ?? ""), reason.slice(0, 500));
  if ("error" in res && res.error) return { error: res.error };
  refresh();
  return { success: "Výběr zamítnut a peníze vráceny", ts: Date.now() };
}

/* Users -------------------------------------------------------------- */

export async function adjustBalanceAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const res = await adjustBalance(Object.fromEntries(formData));
  if (res.ok) refresh();
  return toForm(res);
}

export async function setUserRoleAction(userId: string, role: "user" | "admin") {
  const admin = await requireAdmin();
  if (admin.id === userId) return { error: "Sám sobě roli měnit nemůžeš" };
  const res = await setUserRole(userId, role);
  refresh();
  return res.ok ? { ok: true } : { error: res.error };
}

/* Partners ----------------------------------------------------------- */

export async function savePartnerAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const res = await savePartner(Object.fromEntries(formData));
  if (res.ok) refresh();
  return toForm(res);
}

export async function deletePartnerAction(partnerId: string) {
  await requireAdmin();
  const res = await deletePartner(partnerId);
  refresh();
  return res.ok ? { ok: true } : { error: res.error };
}

/* Offers ------------------------------------------------------------- */

export async function saveOfferAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const res = await saveOffer(Object.fromEntries(formData));
  if (!res.ok) return toForm(res);
  refresh();
  redirect("/admin/nabidky?saved=1");
}

export async function setOfferActiveAction(offerId: string, active: boolean) {
  await requireAdmin();
  const res = await setOfferActive(offerId, active);
  refresh();
  return res.ok ? { ok: true } : { error: res.error };
}

export async function deleteOfferAction(offerId: string) {
  await requireAdmin();
  const res = await deleteOffer(offerId);
  refresh();
  return res.ok ? { ok: true } : { error: res.error };
}
