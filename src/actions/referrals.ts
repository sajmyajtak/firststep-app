"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser, requireAdmin } from "@/lib/auth";
import {
  assignCode,
  removeUserCode,
  reportCode,
  saveUserCode,
  setCodeStatus,
  setSuggestionStatus,
  suggestProgram,
} from "@/lib/referrals";
import type { FormState } from "./types";

/** Hands the user a community code for the program (assigned once, then remembered). */
export async function getCommunityCodeAction(offerId: string) {
  const user = await getCurrentUser();
  if (!user) return { error: "auth" };
  const code = await assignCode(offerId, user.id);
  revalidatePath(`/nabidky`, "layout");
  return code ? { ok: true, code } : { error: "Zatím tu nikdo kód nesdílí. Zkus to později nebo použij hlavní odkaz." };
}

export async function reportCodeAction(offerId: string) {
  const user = await getCurrentUser();
  if (!user) return { error: "auth" };
  const next = await reportCode(offerId, user.id);
  revalidatePath(`/nabidky`, "layout");
  return next ? { ok: true, code: next } : { error: "Díky za nahlášení. Další kód zatím není k dispozici." };
}

export async function saveMyCodeAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Nejdřív se přihlas" };
  const res = await saveUserCode(user.id, String(formData.get("offerId") ?? ""), {
    code: String(formData.get("code") ?? ""),
    url: String(formData.get("url") ?? ""),
  });
  if (!res.ok) return { error: res.error };
  revalidatePath("/", "layout");
  return { success: "Kód uložen. Budeme ho nabízet nováčkům po řadě s ostatními.", ts: Date.now() };
}

export async function removeMyCodeAction(codeId: string) {
  const user = await getCurrentUser();
  if (!user) return { error: "auth" };
  await removeUserCode(user.id, codeId);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function suggestProgramAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  const res = await suggestProgram(user?.id ?? null, {
    name: String(formData.get("name") ?? ""),
    url: String(formData.get("url") ?? ""),
    bonus: String(formData.get("bonus") ?? ""),
  });
  if (!res.ok) return { error: res.error };
  return { success: "Díky! Podíváme se na to a program přidáme.", ts: Date.now() };
}

export async function setCodeStatusAction(codeId: string, status: "active" | "hidden") {
  await requireAdmin();
  await setCodeStatus(codeId, status);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function setSuggestionStatusAction(id: string, status: "new" | "added" | "declined") {
  await requireAdmin();
  await setSuggestionStatus(id, status);
  revalidatePath("/", "layout");
  return { ok: true };
}
