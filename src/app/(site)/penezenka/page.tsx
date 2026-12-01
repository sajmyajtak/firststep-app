import { desc, eq } from "drizzle-orm";
import { ArrowDownLeft, ArrowUpRight, CalendarCheck, Gift, Hourglass, Landmark, Settings2, Users, Wallet, Wrench } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ActivateWalletCard } from "@/components/dashboard/activate-wallet";
import { LevelPill } from "@/components/dashboard/level-pill";
import { PayoutForm } from "@/components/wallet/payout-form";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth";
import { MIN_PAYOUT, WALLET_ACTIVATION_BONUS } from "@/lib/constants";
import { db } from "@/lib/db";
import { payouts, transactions, users, type TransactionType } from "@/lib/db/schema";
import { getLevel } from "@/lib/levels";
import { formatDate, formatDateTime, formatMoney, formatSigned } from "@/lib/format";
import { cn } from "@/lib/utils";
import { getWalletSummary } from "@/lib/wallet";

export const metadata: Metadata = { title: "Peněženka" };

const TX_ICON: Record<TransactionType, typeof Gift> = {
  reward: Gift,
  referral: Users,
  daily: CalendarCheck,
  activation: Wallet,
  payout: Landmark,
  payout_refund: ArrowDownLeft,
  adjustment: Wrench,
};

export default async function WalletPage() {
  const user = await requireUser("/penezenka");
  const [wallet, history, payoutRows, level, row] = await Promise.all([
    getWalletSummary(user.id),
    db.query.transactions.findMany({
      where: eq(transactions.userId, user.id),
      orderBy: desc(transactions.createdAt),
      limit: 100,
    }),
    db.query.payouts.findMany({ where: eq(payouts.userId, user.id), orderBy: desc(payouts.createdAt), limit: 20 }),
    getLevel(user.id),
    db.query.users.findFirst({ where: eq(users.id, user.id), columns: { walletActivatedAt: true } }),
  ]);
  const openPayout = payoutRows.some((p) => p.status === "requested");

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">Peněženka</h1>
        <LevelPill level={level} />
      </div>
      {!row?.walletActivatedAt && (
        <div className="mb-5">
          <ActivateWalletCard bonus={WALLET_ACTIVATION_BONUS} defaultName={user.name} />
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.2fr_1fr]">
        <div className="flex flex-col gap-5">
          <Card className="relative overflow-hidden border-transparent bg-night p-6 text-white sm:p-8">
            <div className="pointer-events-none absolute -top-24 -right-16 size-64 rounded-full bg-brand opacity-40 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 left-10 size-56 rounded-full bg-action opacity-20 blur-3xl" />
            <p className="relative text-sm text-white/70">K výběru</p>
            <p className="relative mt-2 text-6xl font-semibold tracking-tight">{formatMoney(wallet.balance)}</p>
            <div className="relative mt-8 grid grid-cols-3 gap-4 border-t border-white/10 pt-5">
              {[
                { k: "Celkem získáno", v: wallet.earned },
                { k: "Čeká na ověření", v: wallet.pending },
                { k: "Vybráno na účet", v: wallet.paidOut },
              ].map((s) => (
                <div key={s.k}>
                  <p className="text-xs text-white/60">{s.k}</p>
                  <p className="mt-0.5 text-lg font-semibold">{formatMoney(s.v)}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Pohyby</CardTitle>
              <span className="text-xs text-muted-fg">{history.length} záznamů</span>
            </CardHeader>
            <CardContent className="px-2 pt-3 sm:px-3">
              {history.length === 0 ? (
                <p className="px-3 py-8 text-center text-sm text-muted-fg">Zatím žádné pohyby. Splň první výzvu!</p>
              ) : (
                <ul className="flex flex-col">
                  {history.map((t) => {
                    const Icon = t.amount < 0 ? ArrowUpRight : TX_ICON[t.type];
                    return (
                      <li key={t.id} className="flex items-center gap-3 rounded-xl px-3 py-3">
                        <span
                          className={cn(
                            "grid size-10 shrink-0 place-items-center rounded-full",
                            t.amount < 0 ? "bg-muted text-muted-fg" : "bg-brand-soft text-brand",
                          )}
                        >
                          <Icon className="size-[18px]" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{t.description}</p>
                          <p className="text-xs text-muted-fg">{formatDateTime(t.createdAt)}</p>
                        </div>
                        <span className={cn("text-sm font-semibold tabular-nums", t.amount < 0 ? "text-fg" : "text-money")}>
                          {formatSigned(t.amount)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Vybrat na účet</CardTitle>
            </CardHeader>
            <CardContent>
              <PayoutForm
                balance={wallet.balance}
                minPayout={MIN_PAYOUT}
                defaultAccount={user.payoutAccount}
                defaultName={user.payoutName ?? user.name}
                hasOpenPayout={openPayout}
              />
            </CardContent>
          </Card>

          {wallet.pendingCount > 0 && (
            <Card className="flex items-start gap-3 p-5">
              <Hourglass className="mt-0.5 size-5 shrink-0 text-[color-mix(in_oklch,var(--warning)_70%,var(--fg))]" />
              <div className="text-sm">
                <p className="font-medium">
                  {formatMoney(wallet.pending)} čeká na ověření ({wallet.pendingCount}{" "}
                  {wallet.pendingCount === 1 ? "výzva" : wallet.pendingCount < 5 ? "výzvy" : "výzev"})
                </p>
                <p className="mt-0.5 text-muted-fg">Po potvrzení partnerem se peníze přesunou sem a půjdou vybrat.</p>
              </div>
            </Card>
          )}

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Výběry</CardTitle>
              <Link href="/nastaveni" className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline">
                <Settings2 className="size-3.5" /> Účet pro výplaty
              </Link>
            </CardHeader>
            <CardContent className="pt-3">
              {payoutRows.length === 0 ? (
                <p className="text-sm text-muted-fg">Zatím jsi nic nevybíral(a).</p>
              ) : (
                <ul className="flex flex-col divide-y divide-border">
                  {payoutRows.map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium">{formatMoney(p.amount)}</p>
                        <p className="truncate text-xs text-muted-fg">
                          {formatDate(p.createdAt)} · {p.account}
                        </p>
                        {p.status === "rejected" && p.adminNote && <p className="mt-0.5 text-xs text-danger">{p.adminNote}</p>}
                      </div>
                      {p.status === "paid" ? (
                        <Badge variant="success">Odesláno</Badge>
                      ) : p.status === "rejected" ? (
                        <Badge variant="danger">Zamítnuto</Badge>
                      ) : (
                        <Badge variant="warning">Zpracováváme</Badge>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
