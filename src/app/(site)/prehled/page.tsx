import { eq } from "drizzle-orm";
import { ArrowRight, Hourglass, LineChart, Ticket, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FlashToast } from "@/components/common/flash-toast";
import { ActivateWalletCard } from "@/components/dashboard/activate-wallet";
import { LevelPill } from "@/components/dashboard/level-pill";
import { OfferTip } from "@/components/dashboard/offer-tip";
import { PillarTabs } from "@/components/dashboard/pillar-tabs";
import { InsightCard } from "@/components/insights/insight-card";
import { ClaimStatusBadge } from "@/components/offers/claim-status";
import { PartnerLogo } from "@/components/offers/partner-logo";
import { DailyBonus } from "@/components/wallet/daily-bonus";
import { Card } from "@/components/ui/card";
import { requireUser } from "@/lib/auth";
import { DAILY_BONUS_SCHEDULE, MIN_PAYOUT, PILLARS, REFERRAL_BONUS, WALLET_ACTIVATION_BONUS, pillarOf } from "@/lib/constants";
import { db } from "@/lib/db";
import { bankTransactions, users } from "@/lib/db/schema";
import { formatMoney } from "@/lib/format";
import { analyze } from "@/lib/insights";
import { getLevel } from "@/lib/levels";
import { getAvailableTotal, getOffers, getUserClaims } from "@/lib/offers";
import { getUserCodes } from "@/lib/referrals";
import { dailyState, getWalletSummary } from "@/lib/wallet";

export const metadata: Metadata = { title: "Přehled" };

export default async function DashboardPage() {
  const user = await requireUser("/prehled");
  const [wallet, available, offers, claims, row, level, statementLines, myCodes] = await Promise.all([
    getWalletSummary(user.id),
    getAvailableTotal(user.id),
    getOffers({ userId: user.id, onlyAvailable: true, excludeDismissed: true, sort: "recommended", limit: 60 }),
    getUserClaims(user.id),
    db.query.users.findFirst({
      where: eq(users.id, user.id),
      columns: { dailyStreak: true, lastDailyDate: true, walletActivatedAt: true },
    }),
    getLevel(user.id),
    db.$count(bankTransactions, eq(bankTransactions.userId, user.id)),
    getUserCodes(user.id),
  ]);
  const insights = statementLines > 0 ? (await analyze(user.id)).insights : [];
  const daily = dailyState(row ?? { dailyStreak: 0, lastDailyDate: null });
  const active = claims.filter((c) => c.status === "started" || c.status === "submitted" || c.status === "rejected");
  const firstName = user.name.split(" ")[0];

  const tabs = PILLARS.map((p) => {
    const tips = insights.filter((i) => i.pillar === p.id);
    const linked = new Set(tips.map((t) => t.offer?.slug).filter(Boolean));
    const list = offers.filter((o) => pillarOf(o.category) === p.id && !linked.has(o.slug)).slice(0, 6);
    return {
      id: p.id,
      label: p.label,
      count: tips.length + list.length,
      content: (
        <div className="flex flex-col gap-3">
          {tips.map((t) => (
            <InsightCard key={t.id} insight={t} />
          ))}
          {list.map((o) => (
            <OfferTip key={o.id} offer={o} />
          ))}
          {tips.length + list.length === 0 && (
            <p className="rounded-3xl border border-dashed border-border p-6 text-center text-sm text-muted-fg">
              Tady máš všechno hotovo. Mrkni do ostatních záložek nebo do{" "}
              <Link href="/nabidky" className="font-medium text-brand hover:underline">
                všech bonusů
              </Link>
              .
            </p>
          )}
        </div>
      ),
    };
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <Suspense>
        <FlashToast messages={{ welcome: `Vítej, ${firstName}! Vyber si první bonus 🎉` }} />
      </Suspense>

      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-muted-fg">Ahoj {firstName} 👋</p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Přehled</h1>
        </div>
        <Link href="/moje-vyzvy?stav=approved">
          <LevelPill level={level} />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
        <div className="flex min-w-0 flex-col gap-6">
          {/* wallet bar */}
          <Link
            href="/penezenka"
            className="relative flex flex-wrap items-center gap-x-6 gap-y-3 overflow-hidden rounded-3xl bg-night p-5 text-on-night shadow-[var(--shadow-lift)] sm:p-6"
          >
            <div className="pointer-events-none absolute -top-20 -right-10 size-56 rounded-full bg-action opacity-15 blur-3xl" />
            <div className="relative">
              <p className="text-sm text-on-night-2">Peněženka</p>
              <p className="text-4xl font-bold tracking-tight sm:text-5xl">{formatMoney(wallet.balance)}</p>
            </div>
            <div className="relative flex flex-col gap-1 text-sm text-on-night-2">
              <span className="inline-flex items-center gap-1.5">
                <Hourglass className="size-3.5" /> Čeká na ověření: <strong className="text-on-night">{formatMoney(wallet.pending)}</strong>
              </span>
              <span>V bonusech můžeš získat: <strong className="text-action">{formatMoney(available.sum)}</strong></span>
            </div>
            <span className="relative ml-auto inline-flex h-11 items-center gap-2 rounded-full bg-action px-5 text-sm font-semibold text-action-fg">
              {wallet.balance >= MIN_PAYOUT ? "Vybrat na účet" : `Výběr od ${formatMoney(MIN_PAYOUT)}`} <ArrowRight className="size-4" />
            </span>
          </Link>

          {!row?.walletActivatedAt && <ActivateWalletCard bonus={WALLET_ACTIVATION_BONUS} defaultName={user.name} />}

          {statementLines === 0 && (
            <Link
              href="/propojit"
              className="flex items-center gap-4 rounded-3xl border border-dashed border-brand/40 bg-brand-soft/40 p-5 transition-colors hover:bg-brand-soft/70"
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand text-brand-fg">
                <LineChart className="size-5" />
              </span>
              <span className="flex-1">
                <span className="block font-semibold">Ukaž mi své platby a já najdu, kde ušetřit</span>
                <span className="block text-sm text-muted-fg">Nahraj výpis z banky — tipy pro tebe se objeví tady v záložkách.</span>
              </span>
              <ArrowRight className="size-5 text-muted-fg" />
            </Link>
          )}

          <section>
            <PillarTabs tabs={tabs} initial={insights.length ? insights[0]!.pillar : "earn"} />
          </section>
        </div>

        <aside className="flex flex-col gap-6">
          <DailyBonus {...daily} schedule={DAILY_BONUS_SCHEDULE} />

          {active.length > 0 && (
            <Card className="p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-bold">Rozpracované</h2>
                <Link href="/moje-vyzvy" className="text-sm font-medium text-brand hover:underline">
                  Vše
                </Link>
              </div>
              <ul className="-mx-2 flex flex-col">
                {active.slice(0, 4).map((c) => (
                  <li key={c.id}>
                    <Link href={`/nabidky/${c.offer.slug}`} className="flex items-center gap-3 rounded-2xl px-2 py-2.5 hover:bg-muted">
                      <PartnerLogo partner={c.offer.partner} size="sm" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{c.offer.title}</span>
                        <ClaimStatusBadge status={c.status} className="mt-1" />
                      </span>
                      <span className="text-sm font-semibold text-money">+{formatMoney(c.reward + c.offer.serviceBonus)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Link
            href="/moje-kody"
            className="flex items-center gap-4 rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-soft)] transition-colors hover:bg-muted/50"
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand">
              <Ticket className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">
                {myCodes.length ? `Sdílíš ${myCodes.length} ${myCodes.length === 1 ? "kód" : myCodes.length < 5 ? "kódy" : "kódů"}` : "Sdílej svoje kódy"}
              </span>
              <span className="block text-sm text-muted-fg">
                {myCodes.length
                  ? `Nováčci je dostali ${myCodes.reduce((s, c) => s + c.uses, 0)}× — bonusy ti posílá služba.`
                  : "Máš účet s bonusem za doporučení? Přidej kód a vydělávej."}
              </span>
            </span>
            <ArrowRight className="size-5 shrink-0 text-muted-fg" />
          </Link>

          <Link
            href="/pozvi-pratele"
            className="group relative overflow-hidden rounded-3xl bg-night-2 p-6 text-on-night shadow-[var(--shadow-lift)]"
          >
            <Users className="size-6 text-action" />
            <p className="mt-3 text-lg font-bold tracking-tight">Kamarádi jsou k nezaplacení</p>
            <p className="mt-1 text-sm text-on-night-2">Po první splněné výzvě dostanete oba {formatMoney(REFERRAL_BONUS)}.</p>
            <div className="mt-4 flex items-center gap-2 text-sm">
              <span className="rounded-full bg-white px-3 py-1 font-semibold text-night">Ty +{formatMoney(REFERRAL_BONUS)}</span>
              <span className="text-on-night-2">+</span>
              <span className="rounded-full bg-white px-3 py-1 font-semibold text-night">Kámoš +{formatMoney(REFERRAL_BONUS)}</span>
            </div>
          </Link>
        </aside>
      </div>
    </div>
  );
}
