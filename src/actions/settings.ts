"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { destroySession, requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { hashPassword, verifyPassword } from "@/lib/password";
import type { FormState } from "./types";

const profileSchema = z.object({
  name: z.string().trim().min(2, "Zadej aspoň 2 znaky").max(60),
  bio: z.string().trim().max(300, "Maximálně 300 znaků"),
  avatarUrl: z
    .string()
    .trim()
    .max(500)
    .refine((v) => v === "" || v.startsWith("/") || /^https?:\/\//.test(v), "Neplatný obrázek")
    .transform((v) => (v === "" ? null : v)),
});

export async function updateProfileAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("/settings");
  const parsed = profileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  await db.update(users).set(parsed.data).where(eq(users.id, user.id));
  revalidatePath("/", "layout");
  return { success: "Profil uložen", ts: Date.now() };
}

const passwordSchema = z
  .object({
    current: z.string().min(1, "Zadej současné heslo"),
    next: z.string().min(8, "Nové heslo musí mít aspoň 8 znaků").max(200),
    confirm: z.string(),
  })
  .refine((d) => d.next === d.confirm, { path: ["confirm"], message: "Hesla se neshodují" });

export async function changePasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("/settings");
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
  const user = await requireUser("/settings");
  if (String(formData.get("confirm") ?? "").trim().toLowerCase() !== user.email.toLowerCase()) {
    return { fieldErrors: { confirm: ["Pro potvrzení napiš svůj e-mail"] } };
  }
  await destroySession();
  await db.delete(users).where(eq(users.id, user.id));
  redirect("/?deleted=1");
}
