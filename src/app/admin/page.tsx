import { desc, eq, sql } from "drizzle-orm";
import { ClipboardCheck, Gift, Landmark, PiggyBank, Users, Wallet } from "lucide-react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { CopyField } from "@/components/common/copy-field";
import { ClaimStatusBadge } from "@/components/offers/claim-status";
import { PartnerLogo } from "@/components/offers/partner-logo";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { db } from "@/lib/db";
import { claims, offers, partners, payouts, transactions, users } from "@/lib/db/schema";
import { formatMoney, formatNumber, timeAgo } from "@/lib/format";
import { activeOfferWhere } from "@/lib/offers";

export const metadata: Metadata = { title: "Administrace" };

export default async function AdminHome() {
  const h = await headers();
  const origin = process.env.APP_URL?.replace(/\/$/, "") ?? `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
  const approvedExpr = sql<number>`sum(case when ${claims.status} = 'approved' then 1 else 0 end)`.mapWith(Number);
  const [userCount, activeOffers, [pending], [requested], [liability], [rewardsPaid], recent, top] = await Promise.all([
    db.$count(users),
    db.$count(offers, activeOfferWhere()),
    db
      .select({ n: sql<number>`count(*)`.mapWith(Number), sum: sql<number>`coalesce(sum(${claims.reward}),0)`.mapWith(Number) })
      .from(claims)
      .where(eq(claims.status, "submitted")),
    db
      .select({ n: sql<number>`count(*)`.mapWith(Number), sum: sql<number>`coalesce(sum(${payouts.amount}),0)`.mapWith(Number) })
      .from(payouts)
      .where(eq(payouts.status, "requested")),
    db.select({ sum: sql<number>`coalesce(sum(${transactions.amount}),0)`.mapWith(Number) }).from(transactions),
    db
      .select({ sum: sql<number>`coalesce(sum(${transactions.amount}),0)`.mapWith(Number) })
      .from(transactions)
      .where(eq(transactions.type, "reward")),
    db.query.claims.findMany({
      orderBy: desc(claims.startedAt),
      limit: 8,
      with: { user: { columns: { name: true } }, offer: { with: { partner: true } } },
    }),
    db
      .select({
        id: offers.id,
        title: offers.title,
        partner: { name: partners.name, color: partners.color, logoUrl: partners.logoUrl },
        approved: approvedExpr,
        started: sql<number>`count(${claims.id})`.mapWith(Number),
      })
      .from(offers)
      .innerJoin(partners, eq(partners.id, offers.partnerId))
      .leftJoin(claims, eq(claims.offerId, offers.id))
      .groupBy(offers.id)
      .orderBy(desc(approvedExpr))
      .limit(6),
  ]);

  const tiles = [
    { icon: ClipboardCheck, k: "Ke schválení", v: formatNumber(pending?.n ?? 0), sub: formatMoney(pending?.sum ?? 0), href: "/admin/vyzvy" },
    { icon: Landmark, k: "Výplaty ke zpracování", v: formatNumber(requested?.n ?? 0), sub: formatMoney(requested?.sum ?? 0), href: "/admin/vyplaty" },
    { icon: Wallet, k: "Zůstatky uživatelů", v: formatMoney(liability?.sum ?? 0), sub: "závazek k výplatě", href: "/admin/uzivatele" },
    { icon: PiggyBank, k: "Odměny vyplacené celkem", v: formatMoney(rewardsPaid?.sum ?? 0), sub: "schválené výzvy", href: "/admin/vyzvy?stav=approved" },
    { icon: Users, k: "Uživatelé", v: formatNumber(userCount), sub: "registrovaní", href: "/admin/uzivatele" },
    { icon: Gift, k: "Aktivní nabídky", v: formatNumber(activeOffers), sub: "právě viditelné", href: "/admin/nabidky" },
  ];

  return (
    <>
      <PageHeader title="Administrace" description="Co je potřeba vyřídit a jak se daří nabídkám." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {tiles.map((t) => (
          <Link key={t.k} href={t.href} className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)] transition-shadow hover:shadow-[var(--shadow-lift)]">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-fg">{t.k}</p>
              <t.icon className="size-4 text-muted-fg" />
            </div>
            <p className="mt-2 text-3xl font-semibold tracking-tight">{t.v}</p>
            <p className="text-xs text-muted-fg">{t.sub}</p>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Poslední aktivita</CardTitle>
          </CardHeader>
          <CardContent className="pt-3">
            <ul className="flex flex-col divide-y divide-border">
              {recent.map((c) => (
                <li key={c.id} className="flex items-center gap-3 py-3">
                  <PartnerLogo partner={c.offer.partner} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{c.offer.title}</p>
                    <p className="text-xs text-muted-fg">
                      {c.user.name} · {timeAgo(c.submittedAt ?? c.startedAt)}
                    </p>
                  </div>
                  <ClaimStatusBadge status={c.status} />
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Nejúspěšnější nabídky</CardTitle>
            <CardDescription>Podle počtu schválených výzev</CardDescription>
          </CardHeader>
          <CardContent className="pt-3">
            <ul className="flex flex-col divide-y divide-border">
              {top.map((o) => (
                <li key={o.id} className="flex items-center gap-3 py-3">
                  <PartnerLogo partner={o.partner} size="sm" />
                  <p className="min-w-0 flex-1 truncate text-sm font-medium">{o.title}</p>
                  <p className="text-right text-xs text-muted-fg">
                    <span className="text-sm font-semibold text-fg">{o.approved}</span> schváleno
                    <br />
                    {o.started} zahájeno
                  </p>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Automatické potvrzování od partnerů (postback)</CardTitle>
          <CardDescription>
            Pošli tuto adresu partnerovi nebo affiliate síti. Při potvrzení konverze ji zavolají a odměna se připíše
            automaticky. {process.env.POSTBACK_SECRET ? "" : "Nejdřív nastav POSTBACK_SECRET v .env."}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <CopyField value={`${origin}/api/postback?click_id={click_id}&status=approved&secret=TVUJ_POSTBACK_SECRET`} />
          <p className="text-xs text-muted-fg">
            <code>status</code> může být <code>approved</code>, <code>rejected</code> (+ <code>reason</code>) nebo{" "}
            <code>pending</code>. Secret lze poslat i v hlavičce <code>x-postback-secret</code>.
          </p>
        </CardContent>
      </Card>
    </>
  );
}
