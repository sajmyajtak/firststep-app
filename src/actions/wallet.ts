"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { isValidAccount, normalizeAccount } from "@/lib/bank-account";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { formatMoney } from "@/lib/format";
import { activateWallet, claimDailyBonus, requestPayout } from "@/lib/wallet";
import type { FormState } from "./types";

const payoutSchema = z.object({
  amount: z.coerce.number({ error: "Zadej částku" }).int("Zadej celé koruny").min(1, "Zadej částku"),
  account: z
    .string()
    .trim()
    .min(1, "Zadej číslo účtu")
    .refine(isValidAccount, "Číslo účtu nebo IBAN není platné")
    .transform(normalizeAccount),
  name: z.string().trim().min(3, "Zadej jméno majitele účtu").max(80),
  remember: z.string().optional(),
});

export async function requestPayoutAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Nejdřív se přihlas" };
  const parsed = payoutSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  const { amount, account, name, remember } = parsed.data;

  // a first payout activates the wallet (and pays the activation bonus)
  const row = await db.query.users.findFirst({ where: eq(users.id, user.id), columns: { walletActivatedAt: true } });
  if (!row?.walletActivatedAt) await activateWallet(user.id, account, name);
  const res = await requestPayout(user.id, { amount: amount * 100, account, name });
  if ("error" in res) return { error: res.error };
  if (remember === "on") {
    await db.update(users).set({ payoutAccount: account, payoutName: name }).where(eq(users.id, user.id));
  }
  revalidatePath("/", "layout");
  return { success: `Žádost o výběr ${formatMoney(amount * 100)} jsme přijali`, ts: Date.now() };
}

export async function claimDailyAction() {
  const user = await getCurrentUser();
  if (!user) return { error: "auth" };
  const res = await claimDailyBonus(user.id);
  if ("error" in res) return { error: res.error };
  revalidatePath("/", "layout");
  return { ok: true, amount: res.amount, streak: res.streak };
}

const activateSchema = z.object({
  account: z
    .string()
    .trim()
    .min(1, "Zadej číslo účtu")
    .refine(isValidAccount, "Číslo účtu nebo IBAN není platné")
    .transform(normalizeAccount),
  name: z.string().trim().min(3, "Zadej jméno majitele účtu").max(80),
});

export async function activateWalletAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Nejdřív se přihlas" };
  const parsed = activateSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  const res = await activateWallet(user.id, parsed.data.account, parsed.data.name);
  revalidatePath("/", "layout");
  return {
    success: res.bonus > 0 ? `Peněženka je aktivní, připsal jsem ti ${formatMoney(res.bonus)} 🎉` : "Účet pro výplaty uložen",
    ts: Date.now(),
  };
}
