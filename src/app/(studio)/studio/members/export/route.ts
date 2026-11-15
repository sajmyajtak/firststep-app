import { getCurrentCreator } from "@/lib/auth";
import { getMembers } from "@/lib/members";

function csvCell(v: unknown) {
  let s = v == null ? "" : String(v);
  // neutralise spreadsheet formula injection
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
}

export async function GET() {
  const creator = await getCurrentCreator();
  if (!creator) return new Response("Unauthorized", { status: 401 });
  const members = await getMembers(creator.id);
  const header = ["Jméno", "E-mail", "Úroveň", "Cena (Kč)", "Stav", "Členem od", "Celkem zaplaceno (Kč)"];
  const rows = members.map((m) => [
    m.name,
    m.email,
    m.tierName ?? "Zdarma",
    m.tierPrice != null ? m.tierPrice / 100 : "",
    m.cancelAtPeriodEnd ? "ruší" : m.status,
    m.createdAt.toISOString().slice(0, 10),
    m.lifetime / 100,
  ]);
  const csv = "﻿" + [header, ...rows].map((r) => r.map(csvCell).join(";")).join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="clenove-${creator.slug}.csv"`,
    },
  });
}
