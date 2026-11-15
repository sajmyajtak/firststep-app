import { desc, like, or, sql } from "drizzle-orm";
import { Search, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import { setUserRoleAction } from "@/actions/admin";
import { AdjustBalanceForm } from "@/components/admin/adjust-balance-form";
import { ActionButton } from "@/components/common/action-button";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { claims, users } from "@/lib/db/schema";
import { qc } from "@/lib/db/sql";
import { formatDate, formatMoney } from "@/lib/format";
import { getBalances } from "@/lib/wallet";

export const metadata: Metadata = { title: "Uživatelé · Administrace" };

export default async function AdminUsersPage({ searchParams }: PageProps<"/admin/uzivatele">) {
  const admin = await requireAdmin();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "";
  const term = `%${q.toLowerCase()}%`;
  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      avatarUrl: users.avatarUrl,
      role: users.role,
      createdAt: users.createdAt,
      approved: sql<number>`(select count(*) from ${claims} where ${qc(claims.userId)} = ${qc(users.id)} and ${qc(claims.status)} = 'approved')`.mapWith(
        Number,
      ),
      referrals: sql<number>`(select count(*) from "users" as "r" where "r"."referred_by_id" = ${qc(users.id)})`.mapWith(Number),
    })
    .from(users)
    .where(q ? or(like(sql`lower(${users.name})`, term), like(sql`lower(${users.email})`, term)) : undefined)
    .orderBy(desc(users.createdAt))
    .limit(200);
  const balances = await getBalances(rows.map((r) => r.id));

  return (
    <>
      <PageHeader title="Uživatelé" description={`Zobrazeno ${rows.length}`} />
      <form className="relative mb-5 max-w-sm">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-fg" />
        <input
          name="q"
          defaultValue={q}
          placeholder="Jméno nebo e-mail"
          className="h-10 w-full rounded-full border border-border bg-card pr-4 pl-10 text-sm focus:border-brand focus:outline-none"
        />
      </form>
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-bg-subtle text-left text-xs text-muted-fg">
              <tr>
                <th className="px-5 py-3 font-medium">Uživatel</th>
                <th className="px-5 py-3 font-medium">Registrace</th>
                <th className="px-5 py-3 text-right font-medium">Splněno</th>
                <th className="px-5 py-3 text-right font-medium">Pozval</th>
                <th className="px-5 py-3 text-right font-medium">Zůstatek</th>
                <th className="px-5 py-3 font-medium">Akce</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((u) => (
                <tr key={u.id}>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar src={u.avatarUrl} name={u.name} size="sm" />
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 font-medium">
                          {u.name} {u.role === "admin" && <Badge variant="brand">admin</Badge>}
                        </p>
                        <p className="truncate text-xs text-muted-fg">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3 whitespace-nowrap text-muted-fg">{formatDate(u.createdAt)}</td>
                  <td className="px-5 py-3 text-right tabular-nums">{u.approved}</td>
                  <td className="px-5 py-3 text-right tabular-nums">{u.referrals}</td>
                  <td className="px-5 py-3 text-right font-semibold whitespace-nowrap tabular-nums">{formatMoney(balances.get(u.id) ?? 0)}</td>
                  <td className="px-5 py-3">
                    <div className="flex flex-wrap items-center gap-1">
                      <AdjustBalanceForm userId={u.id} />
                      {u.id !== admin.id && (
                        <ActionButton
                          variant="ghost"
                          size="sm"
                          action={setUserRoleAction.bind(null, u.id, u.role === "admin" ? "user" : "admin")}
                          confirm="Opravdu?"
                          successMessage="Role změněna"
                        >
                          <ShieldCheck /> {u.role === "admin" ? "Odebrat admina" : "Udělat adminem"}
                        </ActionButton>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
