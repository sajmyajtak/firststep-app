"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { destroySession, requireUser } from "@/lib/auth";
import { isValidAccount, normalizeAccount } from "@/lib/bank-account";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { hashPassword, verifyPassword } from "@/lib/password";
import { getBalance } from "@/lib/wallet";
import type { FormState } from "./types";

const profileSchema = z.object({
  name: z.string().trim().min(2, "Zadej aspoň 2 znaky").max(60),
  avatarUrl: z
    .string()
    .trim()
    .max(500)
    .refine((v) => v === "" || v.startsWith("/"), "Neplatný obrázek")
    .transform((v) => (v === "" ? null : v)),
  payoutAccount: z
    .string()
    .trim()
    .refine((v) => v === "" || isValidAccount(v), "Číslo účtu nebo IBAN není platné")
    .transform((v) => (v === "" ? null : normalizeAccount(v))),
  payoutName: z
    .string()
    .trim()
    .max(80)
    .transform((v) => (v === "" ? null : v)),
});

export async function updateProfileAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("/nastaveni");
  const parsed = profileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  await db.update(users).set(parsed.data).where(eq(users.id, user.id));
  revalidatePath("/", "layout");
  return { success: "Uloženo", ts: Date.now() };
}

const passwordSchema = z
  .object({
    current: z.string().min(1, "Zadej současné heslo"),
    next: z.string().min(8, "Nové heslo musí mít aspoň 8 znaků").max(200),
    confirm: z.string(),
  })
  .refine((d) => d.next === d.confirm, { path: ["confirm"], message: "Hesla se neshodují" });

export async function changePasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("/nastaveni");
  const parsed = passwordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  const row = await db.query.users.findFirst({ where: eq(users.id, user.id) });
  if (!row || !(await verifyPassword(parsed.data.current, row.passwordHash))) {
    return { fieldErrors: { current: ["Současné heslo nesedí"] } };
  }
  await db
    .update(users)
    .set({ passwordHash: await hashPassword(parsed.data.next) })
    .where(eq(users.id, user.id));
  return { success: "Heslo změněno", ts: Date.now() };
}

export async function deleteAccountAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("/nastaveni");
  if (String(formData.get("confirm") ?? "").trim().toLowerCase() !== user.email.toLowerCase()) {
    return { fieldErrors: { confirm: ["Pro potvrzení napiš svůj e-mail"] } };
  }
  if ((await getBalance(user.id)) > 0) {
    return { error: "V peněžence máš ještě peníze. Nejdřív si je vyber." };
  }
  await destroySession();
  await db.delete(users).where(eq(users.id, user.id));
  redirect("/?deleted=1");
}
