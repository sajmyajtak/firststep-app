import { eq } from "drizzle-orm";
import { ArrowRight, Hourglass, Sparkles, Users, Wallet } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FlashToast } from "@/components/common/flash-toast";
import { ClaimStatusBadge } from "@/components/offers/claim-status";
import { OfferCard } from "@/components/offers/offer-card";
import { PartnerLogo } from "@/components/offers/partner-logo";
import { DailyBonus } from "@/components/wallet/daily-bonus";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { requireUser } from "@/lib/auth";
import { DAILY_BONUS_SCHEDULE, MIN_PAYOUT, REFERRAL_BONUS } from "@/lib/constants";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { formatMoney } from "@/lib/format";
import { getAvailableTotal, getOffers, getUserClaims } from "@/lib/offers";
import { dailyState, getWalletSummary } from "@/lib/wallet";

export const metadata: Metadata = { title: "Přehled" };

export default async function DashboardPage() {
  const user = await requireUser("/prehled");
  const [wallet, available, recommended, claims, row] = await Promise.all([
    getWalletSummary(user.id),
    getAvailableTotal(user.id),
    getOffers({ userId: user.id, onlyAvailable: true, sort: "recommended", limit: 6 }),
    getUserClaims(user.id),
    db.query.users.findFirst({ where: eq(users.id, user.id), columns: { dailyStreak: true, lastDailyDate: true } }),
  ]);
  const daily = dailyState(row ?? { dailyStreak: 0, lastDailyDate: null });
  const active = claims.filter((c) => c.status === "started" || c.status === "submitted" || c.status === "rejected");
  const done = claims.filter((c) => c.status === "approved").length;
  const potential = wallet.earned + wallet.pending + available.sum;
  const progress = potential > 0 ? Math.round(((wallet.earned + wallet.pending) / potential) * 100) : 0;
  const firstName = user.name.split(" ")[0];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <Suspense>
        <FlashToast messages={{ welcome: `Vítej, ${firstName}! Vyber si první nabídku 🎉` }} />
      </Suspense>
      <div className="mb-6 flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Ahoj, {firstName} 👋</h1>
        <p className="text-muted-fg">
          {done > 0
            ? `Splnil(a) jsi už ${done} ${done === 1 ? "výzvu" : done < 5 ? "výzvy" : "výzev"}. Jen tak dál!`
            : "Splň první výzvu a získej odměnu ještě tento týden."}
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Wallet */}
        <Card className="relative overflow-hidden border-transparent bg-[#0d2620] p-6 text-white">
          <div className="pointer-events-none absolute -top-20 -right-16 size-56 rounded-full bg-[oklch(0.7_0.16_162)] opacity-40 blur-3xl" />
          <div className="relative flex items-center justify-between">
            <p className="flex items-center gap-2 text-sm text-white/70">
              <Wallet className="size-4" /> Peněženka
            </p>
            <Link href="/penezenka" className="text-xs font-medium text-white/70 hover:text-white">
              Detail →
            </Link>
          </div>
          <p className="relative mt-3 text-5xl font-semibold tracking-tight">{formatMoney(wallet.balance)}</p>
          <div className="relative mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-white/70">
            <span className="inline-flex items-center gap-1.5">
              <Hourglass className="size-3.5" /> Čeká na ověření: <strong className="text-white">{formatMoney(wallet.pending)}</strong>
            </span>
          </div>
          <Link
            href="/penezenka"
            className="relative mt-6 inline-flex h-11 w-full items-center justify-center rounded-full bg-white text-sm font-semibold text-[#0d2620] transition-transform active:scale-[0.98]"
          >
            {wallet.balance >= MIN_PAYOUT ? "Vybrat na účet" : `Výběr od ${formatMoney(MIN_PAYOUT)}`}
          </Link>
        </Card>

        <DailyBonus {...daily} schedule={DAILY_BONUS_SCHEDULE} />

        {/* Potential */}
        <Card className="flex flex-col p-6">
          <p className="flex items-center gap-2 font-semibold">
            <Sparkles className="size-5 text-brand" /> Ještě můžeš získat
          </p>
          <p className="mt-3 text-4xl font-semibold tracking-tight text-money">{formatMoney(available.sum)}</p>
          <p className="mt-1 text-sm text-muted-fg">z {available.count} nabídek, které jsi ještě nezkusil(a)</p>
          <div className="mt-5">
            <div className="mb-1.5 flex justify-between text-xs text-muted-fg">
              <span>Tvůj pokrok</span>
              <span className="font-medium text-fg">{progress} %</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>
          <ButtonLink href="/nabidky" variant="outline" className="mt-auto w-full">
            Procházet nabídky <ArrowRight />
          </ButtonLink>
        </Card>
      </div>

      {active.length > 0 && (
        <section className="mt-10">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-semibold tracking-tight">Rozpracované výzvy</h2>
            <Link href="/moje-vyzvy" className="text-sm font-medium text-brand hover:underline">
              Všechny výzvy
            </Link>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {active.slice(0, 4).map((c) => (
              <Link
                key={c.id}
                href={`/nabidky/${c.offer.slug}`}
                className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-soft)] transition-shadow hover:shadow-[var(--shadow-lift)]"
              >
                <PartnerLogo partner={c.offer.partner} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{c.offer.title}</p>
                  <p className="mt-0.5 text-xs text-muted-fg">
                    {c.status === "started"
                      ? "Další krok: potvrď splnění"
                      : c.status === "submitted"
                        ? `Ověřujeme · obvykle do ${c.offer.confirmDays} dnů`
                        : "Zamítnuto — zkontroluj důvod"}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  <span className="text-sm font-semibold text-money">+{formatMoney(c.reward)}</span>
                  <ClaimStatusBadge status={c.status} />
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {recommended.length > 0 && (
        <section className="mt-10">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-semibold tracking-tight">Doporučené pro tebe</h2>
            <Link href="/nabidky" className="text-sm font-medium text-brand hover:underline">
              Všechny nabídky
            </Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {recommended.map((o) => (
              <OfferCard key={o.id} offer={o} />
            ))}
          </div>
        </section>
      )}

      <section className="mt-10">
        <Link
          href="/pozvi-pratele"
          className="group flex flex-col items-start gap-4 rounded-3xl border border-border bg-gradient-to-br from-brand-soft to-card p-6 shadow-[var(--shadow-soft)] sm:flex-row sm:items-center"
        >
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand text-brand-fg">
            <Users className="size-6" />
          </span>
          <div className="flex-1">
            <p className="font-semibold">Pozvi kamarády a dostanete oba {formatMoney(REFERRAL_BONUS)}</p>
            <p className="mt-0.5 text-sm text-muted-fg">Bonus přijde, jakmile kamarád splní svou první výzvu.</p>
          </div>
          <span className="inline-flex items-center gap-1 text-sm font-medium text-brand">
            Pozvat <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>
      </section>
    </div>
  );
}
