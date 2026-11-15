"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createSession, destroySession, generateReferralCode } from "@/lib/auth";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { notify } from "@/lib/notify";
import { hashPassword, verifyPassword } from "@/lib/password";
import type { FormState } from "./types";

function safeNext(next: FormDataEntryValue | null, fallback: string) {
  const v = typeof next === "string" ? next : "";
  return v.startsWith("/") && !v.startsWith("//") ? v : fallback;
}

const signupSchema = z.object({
  name: z.string().trim().min(2, "Zadej aspoň 2 znaky").max(60, "Maximálně 60 znaků"),
  email: z.email("Zadej platný e-mail").trim().toLowerCase(),
  password: z.string().min(8, "Heslo musí mít aspoň 8 znaků").max(200),
  ref: z
    .string()
    .trim()
    .toUpperCase()
    .max(20)
    .optional()
    .transform((v) => v || undefined),
  terms: z.literal("on", { error: "Pro registraci potvrď souhlas s podmínkami" }),
});

export async function signupAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = signupSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    ref: formData.get("ref") ?? undefined,
    terms: formData.get("terms") ?? undefined,
  });
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  const { name, email, password, ref } = parsed.data;

  const existing = await db.query.users.findFirst({ where: eq(users.email, email) });
  if (existing) return { fieldErrors: { email: ["Účet s tímto e-mailem už existuje"] } };

  let referredById: string | null = null;
  if (ref) {
    const inviter = await db.query.users.findFirst({ where: eq(users.referralCode, ref) });
    if (!inviter) return { fieldErrors: { ref: ["Tento kód pozvánky neexistuje"] } };
    referredById = inviter.id;
  }

  let referralCode = generateReferralCode();
  while (await db.query.users.findFirst({ where: eq(users.referralCode, referralCode) })) {
    referralCode = generateReferralCode();
  }

  const [user] = await db
    .insert(users)
    .values({ name, email, passwordHash: await hashPassword(password), referralCode, referredById })
    .returning({ id: users.id });
  await notify(user!.id, {
    type: "welcome",
    title: `Vítej, ${name.split(" ")[0]}! 👋`,
    body: "Vyber si první nabídku a začni sbírat odměny.",
    href: "/nabidky",
  });
  await createSession(user!.id);
  redirect(safeNext(formData.get("next"), "/prehled?welcome=1"));
}

const loginSchema = z.object({
  email: z.email("Zadej platný e-mail").trim().toLowerCase(),
  password: z.string().min(1, "Zadej heslo"),
});

export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  const user = await db.query.users.findFirst({ where: eq(users.email, parsed.data.email) });
  if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
    return { error: "Nesprávný e-mail nebo heslo" };
  }
  await createSession(user.id);
  redirect(safeNext(formData.get("next"), "/prehled"));
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}
