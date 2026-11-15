import { eq, sql } from "drizzle-orm";
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  CheckCircle2,
  HandCoins,
  MousePointerClick,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { FlashToast } from "@/components/common/flash-toast";
import { OfferCard } from "@/components/offers/offer-card";
import { PartnerLogo } from "@/components/offers/partner-logo";
import { ButtonLink } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";
import { CATEGORIES, MIN_PAYOUT, REFERRAL_BONUS } from "@/lib/constants";
import { db } from "@/lib/db";
import { transactions, users } from "@/lib/db/schema";
import { formatMoney, formatNumber } from "@/lib/format";
import { getAvailableTotal, getOffers } from "@/lib/offers";

export default async function LandingPage() {
  if (await getCurrentUser()) redirect("/prehled");

  const [offers, available, userCount, [paid]] = await Promise.all([
    getOffers({ sort: "recommended", limit: 6 }),
    getAvailableTotal(),
    db.$count(users),
    db
      .select({ sum: sql<number>`coalesce(sum(${transactions.amount}), 0)`.mapWith(Number) })
      .from(transactions)
      .where(eq(transactions.type, "reward")),
  ]);
  const categoryCounts = new Map<string, number>();
  for (const o of await getOffers({ limit: 500 })) {
    categoryCounts.set(o.category, (categoryCounts.get(o.category) ?? 0) + 1);
  }
  const heroOffers = offers.slice(0, 3);

  return (
    <>
      <Suspense>
        <FlashToast />
      </Suspense>

      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div className="bg-grid absolute inset-0 [mask-image:radial-gradient(70%_60%_at_50%_0%,black,transparent)]" />
          <div className="absolute -top-40 left-1/3 size-[620px] rounded-full bg-[oklch(0.7_0.16_162)] opacity-25 blur-[120px]" />
          <div className="absolute top-24 right-[-8%] size-[420px] animate-float rounded-full bg-[oklch(0.85_0.17_125)] opacity-25 blur-[100px]" />
        </div>
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-4 pt-14 pb-20 sm:px-6 lg:grid-cols-[1.15fr_1fr] lg:pt-20 lg:pb-24">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card/70 px-3 py-1 text-xs font-medium text-muted-fg shadow-[var(--shadow-soft)] backdrop-blur">
              <Sparkles className="size-3.5 text-brand" />
              Teď můžeš získat až <strong className="text-money">{formatMoney(available.sum)}</strong>
            </span>
            <h1 className="mt-6 text-5xl leading-[1.02] font-semibold tracking-[-0.035em] text-balance sm:text-6xl">
              Dostaň zaplaceno za <span className="text-gradient">první kroky.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-pretty text-muted-fg">
              Nový účet v bance, levnější tarif, jiný dodavatel energie. Banky a firmy za nové zákazníky platí — u nás
              tu odměnu dostaneš ty. Skutečné peníze, žádné body.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/signup" size="lg">
                Začít vydělávat <ArrowRight />
              </ButtonLink>
              <ButtonLink href="/nabidky" size="lg" variant="outline">
                Prohlédnout nabídky
              </ButtonLink>
            </div>
            <div className="mt-10 grid max-w-md grid-cols-3 gap-6">
              {[
                { v: formatNumber(available.count), k: "aktivních nabídek" },
                { v: formatMoney(paid?.sum ?? 0), k: "už vyplaceno" },
                { v: formatNumber(userCount), k: "uživatelů" },
              ].map((s) => (
                <div key={s.k}>
                  <p className="text-xl font-semibold tracking-tight sm:text-2xl">{s.v}</p>
                  <p className="text-xs text-muted-fg">{s.k}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Visual */}
          <div className="relative mx-auto w-full max-w-sm animate-fade-up [animation-delay:120ms]">
            <div className="rounded-[2.2rem] border border-border bg-card p-3 shadow-[var(--shadow-lift)]">
              <div className="rounded-[1.7rem] bg-bg-subtle p-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold">Ahoj Jano 👋</p>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-money">
                    <Wallet className="size-3.5" /> 1 940 Kč
                  </span>
                </div>
                <div className="mt-4 rounded-2xl bg-[#0f2a22] p-4 text-white">
                  <p className="text-xs text-white/60">Můžeš ještě získat</p>
                  <p className="mt-1 text-3xl font-semibold tracking-tight">{formatMoney(available.sum)}</p>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/15">
                    <div className="h-full w-1/3 rounded-full bg-[oklch(0.85_0.17_125)]" />
                  </div>
                </div>
                <div className="mt-3 flex flex-col gap-2">
                  {heroOffers.map((o) => (
                    <div key={o.id} className="flex items-center gap-3 rounded-2xl bg-card p-3 shadow-[var(--shadow-soft)]">
                      <PartnerLogo partner={o.partner} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold">{o.title}</p>
                        <p className="text-[11px] text-muted-fg">{o.partner.name}</p>
                      </div>
                      <span className="text-sm font-semibold text-money">+{formatMoney(o.reward)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="absolute -bottom-6 -left-8 flex animate-float items-center gap-3 rounded-2xl border border-border bg-card/95 px-4 py-3 shadow-[var(--shadow-lift)] backdrop-blur sm:-left-14">
              <span className="grid size-9 place-items-center rounded-full bg-brand text-brand-fg">
                <CheckCircle2 className="size-5" />
              </span>
              <div>
                <p className="text-sm font-semibold">Odměna připsána</p>
                <p className="text-xs text-muted-fg">Nový účet · +1 500 Kč</p>
              </div>
            </div>
          </div>
        </div>

        <div className="border-y border-border/60 bg-bg-subtle/60">
          <div className="scrollbar-none mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 py-4 sm:px-6">
            {CATEGORIES.map((c) => (
              <Link
                key={c.id}
                href={`/nabidky?kategorie=${c.id}`}
                className="inline-flex shrink-0 items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium transition-colors hover:border-brand hover:text-brand"
              >
                <span>{c.emoji}</span>
                {c.label}
                <span className="rounded-full bg-muted px-1.5 text-xs text-muted-fg">{categoryCounts.get(c.id) ?? 0}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="jak-to-funguje" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold text-brand">Jak to funguje</p>
          <h2 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">Tři kroky a peníze máš na účtu</h2>
        </div>
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {[
            {
              icon: MousePointerClick,
              t: "Vyber si nabídku",
              d: "U každé vidíš odměnu, co přesně udělat, jak dlouho to trvá a kdy dostaneš peníze.",
            },
            {
              icon: BadgeCheck,
              t: "Splň podmínky",
              d: "Klikni na „Začít“, vyřiď vše u partnera a pak nám potvrď, že máš hotovo. Případně přilož snímek obrazovky.",
            },
            {
              icon: Banknote,
              t: "Vyber si peníze",
              d: `Po ověření partnerem ti odměnu připíšeme do peněženky. Od ${formatMoney(MIN_PAYOUT)} si ji pošleš na účet.`,
            },
          ].map((s, i) => (
            <div key={s.t} className="relative rounded-3xl border border-border bg-card p-7 shadow-[var(--shadow-soft)]">
              <span className="absolute top-6 right-7 font-mono text-sm text-muted-fg">0{i + 1}</span>
              <div className="grid size-12 place-items-center rounded-2xl bg-brand-soft text-brand">
                <s.icon className="size-6" />
              </div>
              <h3 className="mt-5 text-xl font-semibold tracking-tight">{s.t}</h3>
              <p className="mt-2 text-muted-fg">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* OFFERS */}
      {offers.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-brand">Nejlepší nabídky</p>
              <h2 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">Na co je teď odměna</h2>
            </div>
            <ButtonLink href="/nabidky" variant="ghost" className="hidden sm:inline-flex">
              Všechny nabídky <ArrowRight />
            </ButtonLink>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {offers.map((o) => (
              <OfferCard key={o.id} offer={o} />
            ))}
          </div>
        </section>
      )}

      {/* WHY */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: HandCoins,
              t: "Proč ti platíme?",
              d: "Partneři nám platí provizi za nové zákazníky. Velkou část ti pošleme dál jako odměnu.",
            },
            { icon: Wallet, t: "Skutečné koruny", d: "Žádné body ani poukázky. Peníze si vybereš na svůj bankovní účet." },
            { icon: ShieldCheck, t: "Zdarma a bez závazků", d: "Za aplikaci nic neplatíš. Každou nabídku můžeš kdykoliv vynechat." },
            {
              icon: Users,
              t: "Pozvi kamarády",
              d: `Za každého, kdo splní první výzvu, dostanete oba ${formatMoney(REFERRAL_BONUS)}.`,
            },
          ].map((f) => (
            <div key={f.t} className="rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-soft)]">
              <f.icon className="size-6 text-brand" />
              <h3 className="mt-4 font-semibold tracking-tight">{f.t}</h3>
              <p className="mt-1.5 text-sm text-muted-fg">{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl scroll-mt-20 px-4 py-12 sm:px-6">
        <h2 className="text-center text-3xl font-semibold tracking-tight sm:text-4xl">Časté dotazy</h2>
        <div className="mt-10 divide-y divide-border rounded-3xl border border-border bg-card">
          {[
            {
              q: "Je to opravdu zdarma?",
              a: "Ano. Vyděláváme na provizích od partnerů, ne na tobě. Za používání aplikace nikdy nic platit nebudeš.",
            },
            {
              q: "Kdy dostanu odměnu?",
              a: "Jakmile partner potvrdí, že jsi podmínky splnil(a). U každé nabídky vidíš obvyklou dobu ověření — často pár dní, u bank i 30–60 dnů, protože čekají třeba na první platby kartou.",
            },
            {
              q: "Jak si peníze vyberu?",
              a: `V Peněžence zadáš číslo účtu nebo IBAN. Výběr je možný od ${formatMoney(MIN_PAYOUT)} a peníze obvykle dorazí do 2 pracovních dnů.`,
            },
            {
              q: "Proč mi výzvu zamítli?",
              a: "Nejčastěji proto, že už jsi u partnera dřív byl(a) zákazníkem, nesplnil(a) jsi všechny podmínky, nebo jsi registraci nedokončil(a) přes náš odkaz. Důvod vždy uvidíš u výzvy.",
            },
            {
              q: "Můžu stejnou nabídku splnit vícekrát?",
              a: "Ne, každou nabídku můžeš splnit jen jednou. Nové nabídky ale přidáváme pravidelně.",
            },
          ].map((f) => (
            <details key={f.q} className="group px-6 py-5 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                {f.q}
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-muted text-lg transition-transform group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="mt-3 text-muted-fg">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-4 pt-12 sm:px-6">
        <div className="relative overflow-hidden rounded-[2rem] bg-[#0d2620] px-6 py-16 text-center text-white sm:px-16">
          <div className="absolute -top-24 -left-20 size-80 rounded-full bg-[oklch(0.7_0.16_162)] opacity-40 blur-3xl" />
          <div className="absolute -right-20 -bottom-24 size-80 rounded-full bg-[oklch(0.85_0.17_125)] opacity-30 blur-3xl" />
          <h2 className="relative text-3xl font-semibold tracking-tight text-balance sm:text-5xl">
            {formatMoney(available.sum)} na tebe čeká.
          </h2>
          <p className="relative mx-auto mt-4 max-w-xl text-white/70">Registrace zabere 30 vteřin. První odměnu můžeš mít ještě dnes.</p>
          <div className="relative mt-8 flex justify-center">
            <Link
              href="/signup"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 font-semibold text-[#0d2620] transition-transform hover:scale-[1.02]"
            >
              Chci odměny <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
