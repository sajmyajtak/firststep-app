import { and, desc, eq, sql } from "drizzle-orm";
import { Banknote, FlaskConical, Percent, Receipt, Wallet } from "lucide-react";
import type { Metadata } from "next";
import { StatTile } from "@/components/studio/stat-tile";
import { Avatar } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { requireCreator } from "@/lib/auth";
import { db } from "@/lib/db";
import { payments, tiers, users } from "@/lib/db/schema";
import { formatDate, formatPrice } from "@/lib/format";
import { isStripeEnabled, PLATFORM_FEE_PERCENT, processDemoRenewals } from "@/lib/payments";

export const metadata: Metadata = { title: "Příjmy · Studio" };

export default async function EarningsPage() {
  const { creator } = await requireCreator();
  await processDemoRenewals({ creatorId: creator.id });

  const [totals] = await db
    .select({
      gross: sql<number>`coalesce(sum(${payments.amount}), 0)`.mapWith(Number),
      fee: sql<number>`coalesce(sum(${payments.fee}), 0)`.mapWith(Number),
      count: sql<number>`count(*)`.mapWith(Number),
    })
    .from(payments)
    .where(and(eq(payments.creatorId, creator.id), eq(payments.status, "succeeded")));

  const monthly = await db
    .select({
      month: sql<string>`strftime('%Y-%m', ${payments.createdAt} / 1000, 'unixepoch', 'localtime')`,
      gross: sql<number>`sum(${payments.amount})`.mapWith(Number),
      fee: sql<number>`sum(${payments.fee})`.mapWith(Number),
      count: sql<number>`count(*)`.mapWith(Number),
    })
    .from(payments)
    .where(and(eq(payments.creatorId, creator.id), eq(payments.status, "succeeded")))
    .groupBy(sql`1`)
    .orderBy(desc(sql`1`))
    .limit(12);

  const recent = await db
    .select({
      id: payments.id,
      amount: payments.amount,
      fee: payments.fee,
      createdAt: payments.createdAt,
      provider: payments.provider,
      name: users.name,
      avatarUrl: users.avatarUrl,
      tierName: tiers.name,
    })
    .from(payments)
    .leftJoin(users, eq(users.id, payments.userId))
    .leftJoin(tiers, eq(tiers.id, payments.tierId))
    .where(eq(payments.creatorId, creator.id))
    .orderBy(desc(payments.createdAt))
    .limit(30);

  const gross = totals?.gross ?? 0;
  const fee = totals?.fee ?? 0;
  const monthName = new Intl.DateTimeFormat("cs-CZ", { month: "long", year: "numeric" });

  return (
    <>
      <PageHeader title="Příjmy" description="Přehled plateb od tvých členů." />

      {!isStripeEnabled() && (
        <div className="mb-6 flex gap-3 rounded-2xl border border-dashed border-[color-mix(in_oklch,var(--warning)_60%,transparent)] bg-[color-mix(in_oklch,var(--warning)_10%,transparent)] px-5 py-4 text-sm">
          <FlaskConical className="mt-0.5 size-5 shrink-0" />
          <p>
            Aplikace běží v <strong>demo režimu plateb</strong> — částky jsou simulované. Po nastavení Stripe klíčů se
            sem začnou propisovat skutečné platby a výplaty půjdou přes Stripe.
          </p>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Hrubé příjmy celkem" value={formatPrice(gross)} icon={Banknote} />
        <StatTile label={`Poplatek platformy (${PLATFORM_FEE_PERCENT} %)`} value={formatPrice(fee)} icon={Percent} />
        <StatTile label="Čistý příjem celkem" value={formatPrice(gross - fee)} icon={Wallet} />
        <StatTile label="Počet plateb" value={String(totals?.count ?? 0)} icon={Receipt} />
      </div>

      {recent.length === 0 ? (
        <EmptyState
          className="mt-6"
          icon={Wallet}
          title="Zatím žádné platby"
          description="Jakmile se k tobě přidá první platící člen, uvidíš tu jeho platbu."
        />
      ) : (
        <div className="mt-6 grid gap-6 xl:grid-cols-[360px_1fr]">
          <Card>
            <CardHeader>
              <CardTitle>Po měsících</CardTitle>
            </CardHeader>
            <CardContent className="pt-3">
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-muted-fg">
                  <tr>
                    <th className="py-2 font-medium">Měsíc</th>
                    <th className="py-2 text-right font-medium">Plateb</th>
                    <th className="py-2 text-right font-medium">Čistě</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {monthly.map((m) => {
                    const [y, mo] = m.month.split("-").map(Number);
                    return (
                      <tr key={m.month}>
                        <td className="py-2.5 capitalize">{monthName.format(new Date(y!, mo! - 1, 1))}</td>
                        <td className="py-2.5 text-right tabular-nums text-muted-fg">{m.count}</td>
                        <td className="py-2.5 text-right font-medium tabular-nums">{formatPrice(m.gross - m.fee)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </CardContent>
          </Card>
          <Card className="overflow-hidden">
            <CardHeader>
              <CardTitle>Poslední platby</CardTitle>
            </CardHeader>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-y border-border bg-bg-subtle text-left text-xs text-muted-fg">
                  <tr>
                    <th className="px-5 py-3 font-medium">Člen</th>
                    <th className="px-5 py-3 font-medium">Úroveň</th>
                    <th className="px-5 py-3 font-medium">Datum</th>
                    <th className="px-5 py-3 text-right font-medium">Částka</th>
                    <th className="px-5 py-3 text-right font-medium">Čistě</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {recent.map((p) => (
                    <tr key={p.id}>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar src={p.avatarUrl} name={p.name ?? "Smazaný účet"} size="xs" />
                          <span className="truncate">{p.name ?? "Smazaný účet"}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-muted-fg">{p.tierName ?? "—"}</td>
                      <td className="px-5 py-3 whitespace-nowrap text-muted-fg">{formatDate(p.createdAt)}</td>
                      <td className="px-5 py-3 text-right whitespace-nowrap tabular-nums">{formatPrice(p.amount, true)}</td>
                      <td className="px-5 py-3 text-right font-medium whitespace-nowrap tabular-nums">
                        {formatPrice(p.amount - p.fee, true)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}
    </>
  );
}
