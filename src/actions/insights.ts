"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { deleteStatement, demoStatementCsv, importStatement } from "@/lib/insights";

const MAX_CSV = 2 * 1024 * 1024;

export async function importStatementAction(csv: string) {
  const user = await getCurrentUser();
  if (!user) return { error: "auth" };
  if (typeof csv !== "string" || csv.length === 0) return { error: "Soubor je prázdný" };
  if (csv.length > MAX_CSV) return { error: "Výpis je větší než 2 MB — vyber kratší období" };
  const res = await importStatement(user.id, csv);
  if (!res.ok) return { error: res.error };
  revalidatePath("/", "layout");
  return { ok: true, imported: res.imported, skipped: res.skipped, tips: res.analysis.insights.length };
}

export async function importDemoStatementAction() {
  const user = await getCurrentUser();
  if (!user) return { error: "auth" };
  const res = await importStatement(user.id, demoStatementCsv());
  if (!res.ok) return { error: res.error };
  revalidatePath("/", "layout");
  return { ok: true, imported: res.imported, skipped: res.skipped, tips: res.analysis.insights.length };
}

export async function deleteStatementAction() {
  const user = await getCurrentUser();
  if (!user) return { error: "auth" };
  await deleteStatement(user.id);
  revalidatePath("/", "layout");
  return { ok: true };
}
