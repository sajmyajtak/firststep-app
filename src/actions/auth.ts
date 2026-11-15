"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createSession, destroySession } from "@/lib/auth";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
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
});

export async function signupAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = signupSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  const { name, email, password } = parsed.data;

  const existing = await db.query.users.findFirst({ where: eq(users.email, email) });
  if (existing) return { fieldErrors: { email: ["Účet s tímto e-mailem už existuje"] } };

  const [user] = await db
    .insert(users)
    .values({ name, email, passwordHash: await hashPassword(password) })
    .returning({ id: users.id });
  await createSession(user!.id);
  redirect(safeNext(formData.get("next"), "/feed?welcome=1"));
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
  redirect(safeNext(formData.get("next"), "/feed"));
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}
