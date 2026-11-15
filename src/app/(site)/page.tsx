import { eq } from "drizzle-orm";
import {
  ArrowRight,
  BarChart3,
  Bell,
  Layers,
  Lock,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { FlashToast } from "@/components/common/flash-toast";
import { CreatorCard } from "@/components/content/creator-card";
import { EarningsCalculator } from "@/components/landing/earnings-calculator";
import { Avatar } from "@/components/ui/avatar";
import { ButtonLink } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";
import { CATEGORIES } from "@/lib/constants";
import { db } from "@/lib/db";
import { creators, memberships } from "@/lib/db/schema";
import { formatNumber, formatPrice } from "@/lib/format";
import { PLATFORM_FEE_PERCENT } from "@/lib/payments";
import { getCreatorCards } from "@/lib/queries";

export default async function LandingPage() {
  if (await getCurrentUser()) redirect("/feed");

  const [featured, creatorCount, memberCount] = await Promise.all([
    getCreatorCards({ sort: "popular", limit: 8 }),
    db.$count(creators),
    db.$count(memberships, eq(memberships.status, "active")),
  ]);
  const stats = { creators: creatorCount, members: memberCount };
  const hero = featured[0];

  return (
    <>
      <Suspense>
        <FlashToast />
      </Suspense>

      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div className="bg-grid absolute inset-0 [mask-image:radial-gradient(70%_60%_at_50%_0%,black,transparent)]" />
          <div className="absolute -top-40 left-1/2 size-[640px] -translate-x-1/2 rounded-full bg-[oklch(0.6_0.22_285)] opacity-25 blur-[120px]" />
          <div className="absolute top-20 right-[-10%] size-[420px] animate-float rounded-full bg-[oklch(0.7_0.2_340)] opacity-20 blur-[100px]" />
        </div>
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-4 pt-16 pb-20 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:pt-24 lg:pb-28">
          <div className="animate-fade-up">
            <Link
              href="/explore"
              className="inline-flex items-center gap-2 rounded-full border border-border bg-card/70 py-1 pr-3 pl-1 text-xs font-medium text-muted-fg shadow-[var(--shadow-soft)] backdrop-blur transition-colors hover:text-fg"
            >
              <span className="rounded-full bg-brand px-2 py-0.5 text-[11px] font-semibold text-brand-fg">Nové</span>
              Objev {formatNumber(stats?.creators ?? 0)} českých tvůrců
              <ArrowRight className="size-3.5" />
            </Link>
            <h1 className="mt-6 text-5xl leading-[1.02] font-semibold tracking-[-0.035em] text-balance sm:text-6xl lg:text-7xl">
              Tvoř to, co miluješ. <span className="text-gradient">Fanoušci tě podrží.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-pretty text-muted-fg">
              FirstStep je místo, kde ti nejvěrnější fanoušci platí měsíční členství za exkluzivní obsah,
              zákulisí a blízký kontakt. Stabilní příjem bez honby za algoritmy.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/signup?next=/studio/onboarding" size="lg">
                Založit stránku zdarma <ArrowRight />
              </ButtonLink>
              <ButtonLink href="/explore" size="lg" variant="outline">
                Objevit tvůrce
              </ButtonLink>
            </div>
            <div className="mt-10 flex items-center gap-4">
              <div className="flex -space-x-2">
                {featured.slice(0, 5).map((c) => (
                  <Avatar key={c.id} src={c.avatarUrl} name={c.name} size="sm" ring />
                ))}
              </div>
              <p className="text-sm text-muted-fg">
                <span className="font-semibold text-fg">{formatNumber(stats?.members ?? 0)} členů</span> už
                podporuje své oblíbené tvůrce
              </p>
            </div>
          </div>

          {/* Visual composition */}
          {hero && (
            <div className="relative mx-auto w-full max-w-md animate-fade-up [animation-delay:120ms] lg:max-w-none">
              <div className="relative rotate-[-2deg] overflow-hidden rounded-3xl border border-border bg-card shadow-[var(--shadow-lift)]">
                <div
                  className="h-40"
                  style={{
                    background: hero.coverUrl
                      ? `url(${hero.coverUrl}) center/cover`
                      : `linear-gradient(135deg, ${hero.accentColor}, #ff7a45)`,
                  }}
                />
                <div className="px-6 pb-6">
                  <Avatar src={hero.avatarUrl} name={hero.name} size="xl" ring className="-mt-12" />
                  <h3 className="mt-3 text-xl font-semibold tracking-tight">{hero.name}</h3>
                  <p className="mt-1 text-sm text-muted-fg">{hero.headline}</p>
                  <div className="mt-5 grid grid-cols-3 gap-2 text-center">
                    {[
                      { k: "Členové", v: formatNumber(hero.memberCount) },
                      { k: "Příspěvky", v: formatNumber(hero.postCount) },
                      { k: "Od", v: hero.minPrice ? formatPrice(hero.minPrice) : "zdarma" },
                    ].map((s) => (
                      <div key={s.k} className="rounded-xl bg-muted px-2 py-3">
                        <p className="text-base font-semibold">{s.v}</p>
                        <p className="text-[11px] text-muted-fg">{s.k}</p>
                      </div>
                    ))}
                  </div>
                  <div
                    className="mt-5 flex h-11 items-center justify-center rounded-full text-sm font-semibold text-white"
                    style={{ background: hero.accentColor }}
                  >
                    Připojit se
                  </div>
                </div>
              </div>

              <div className="absolute top-10 -left-6 flex animate-float items-center gap-3 rounded-2xl border border-border bg-card/90 px-4 py-3 shadow-[var(--shadow-lift)] backdrop-blur sm:-left-14">
                <span className="grid size-9 place-items-center rounded-full bg-[color-mix(in_oklch,var(--success)_18%,transparent)] text-success">
                  <Sparkles className="size-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold">Nový člen!</p>
                  <p className="text-xs text-muted-fg">Úroveň Fanoušek · 249 Kč</p>
                </div>
              </div>
              <div className="absolute -right-4 bottom-16 flex animate-float items-center gap-3 rounded-2xl border border-border bg-card/90 px-4 py-3 shadow-[var(--shadow-lift)] backdrop-blur [animation-delay:-4s] sm:-right-10">
                <span className="grid size-9 place-items-center rounded-full bg-brand-soft text-brand">
                  <BarChart3 className="size-4" />
                </span>
                <div>
                  <p className="text-xs text-muted-fg">Tento měsíc</p>
                  <p className="text-sm font-semibold">+ 38 240 Kč</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* categories */}
        <div className="border-y border-border/60 bg-bg-subtle/60">
          <div className="scrollbar-none mx-auto flex max-w-7xl gap-2 overflow-x-auto px-4 py-4 sm:px-6">
            {CATEGORIES.map((c) => (
              <Link
                key={c.id}
                href={`/explore?category=${c.id}`}
                className="shrink-0 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium transition-colors hover:border-brand hover:text-brand"
              >
                <span className="mr-1.5">{c.emoji}</span>
                {c.label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURED CREATORS */}
      {featured.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-brand">Populární právě teď</p>
              <h2 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">Tvůrci, které lidi milují</h2>
            </div>
            <ButtonLink href="/explore" variant="ghost" className="hidden sm:inline-flex">
              Zobrazit vše <ArrowRight />
            </ButtonLink>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((c) => (
              <CreatorCard key={c.id} creator={c} />
            ))}
          </div>
        </section>
      )}

      {/* HOW IT WORKS */}
      <section id="jak-to-funguje" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold text-brand">Jak to funguje</p>
          <h2 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">Tři kroky k udržitelné tvorbě</h2>
        </div>
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {[
            {
              n: "01",
              t: "Založ si stránku",
              d: "Za dvě minuty máš vlastní adresu, profil a členské úrovně s cenami, které si nastavíš sám(a).",
            },
            {
              n: "02",
              t: "Sdílej exkluzivní obsah",
              d: "Příspěvky, fotky a videa — veřejné, pro všechny členy, nebo jen pro vybrané úrovně.",
            },
            {
              n: "03",
              t: "Dostávej měsíční příjem",
              d: "Fanoušci platí pravidelně každý měsíc. Ty sleduješ růst ve statistikách a soustředíš se na tvorbu.",
            },
          ].map((s) => (
            <div key={s.n} className="rounded-3xl border border-border bg-card p-7 shadow-[var(--shadow-soft)]">
              <span className="font-mono text-sm text-brand">{s.n}</span>
              <h3 className="mt-4 text-xl font-semibold tracking-tight">{s.t}</h3>
              <p className="mt-2 text-muted-fg">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURES BENTO */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="mb-10 max-w-2xl">
          <p className="text-sm font-semibold text-brand">Všechno na jednom místě</p>
          <h2 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">
            Nástroje, které tvůrci opravdu potřebují
          </h2>
        </div>
        <div className="grid gap-4 md:grid-cols-6">
          {[
            {
              icon: Layers,
              t: "Členské úrovně",
              d: "Libovolné úrovně s vlastními benefity, cenou a limitem míst.",
              span: "md:col-span-3",
            },
            {
              icon: Lock,
              t: "Uzamčený obsah",
              d: "Každý příspěvek může být veřejný, pro členy, nebo od konkrétní úrovně.",
              span: "md:col-span-3",
            },
            { icon: BarChart3, t: "Statistiky příjmů", d: "Přehled o růstu, členech a platbách.", span: "md:col-span-2" },
            { icon: MessageCircle, t: "Přímé zprávy", d: "Piš si se svými podporovateli.", span: "md:col-span-2" },
            { icon: Bell, t: "Oznámení", d: "Nový člen, komentář nebo lajk — nic ti neuteče.", span: "md:col-span-2" },
            {
              icon: Zap,
              t: "Bez algoritmů",
              d: "Každý příspěvek dorazí všem členům. Žádné boostování, žádná reklama.",
              span: "md:col-span-3",
            },
            {
              icon: ShieldCheck,
              t: "Bezpečné platby",
              d: "Opakované platby kartou přes Stripe, zrušení jedním kliknutím.",
              span: "md:col-span-3",
            },
          ].map((f) => (
            <div
              key={f.t}
              className={`group rounded-3xl border border-border bg-card p-7 shadow-[var(--shadow-soft)] transition-shadow hover:shadow-[var(--shadow-lift)] ${f.span}`}
            >
              <div className="grid size-11 place-items-center rounded-2xl bg-brand-soft text-brand transition-transform group-hover:scale-110">
                <f.icon className="size-5" />
              </div>
              <h3 className="mt-5 text-lg font-semibold tracking-tight">{f.t}</h3>
              <p className="mt-1.5 text-muted-fg">{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CALCULATOR */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <p className="text-sm font-semibold text-brand">Kalkulačka</p>
          <h2 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">Kolik můžeš vydělávat?</h2>
        </div>
        <EarningsCalculator feePercent={PLATFORM_FEE_PERCENT} />
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl scroll-mt-20 px-4 py-20 sm:px-6">
        <h2 className="text-center text-3xl font-semibold tracking-tight sm:text-4xl">Časté dotazy</h2>
        <div className="mt-10 divide-y divide-border rounded-3xl border border-border bg-card">
          {[
            {
              q: "Kolik stojí používání FirstStep?",
              a: `Založení stránky je zdarma. Z každé platby si platforma bere ${PLATFORM_FEE_PERCENT} %, zbytek jde tobě.`,
            },
            {
              q: "Jak fanoušci platí?",
              a: "Měsíčně kartou. Členství se obnovuje automaticky a fanoušek ho může kdykoliv zrušit — přístup mu zůstane do konce zaplaceného období.",
            },
            {
              q: "Můžu mít i obsah zdarma?",
              a: "Jasně. Příspěvky můžeš zveřejnit pro všechny, pro bezplatné členy, nebo jen pro platící úrovně.",
            },
            {
              q: "Můžu změnit cenu úrovně?",
              a: "Ano, úrovně můžeš kdykoliv upravit, archivovat nebo přidat nové. Archivovaná úroveň zůstane stávajícím členům.",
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
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-[2rem] bg-[#14111f] px-6 py-16 text-center text-white sm:px-16">
          <div className="absolute -top-24 -left-20 size-80 rounded-full bg-[oklch(0.6_0.22_285)] opacity-50 blur-3xl" />
          <div className="absolute -right-20 -bottom-24 size-80 rounded-full bg-[oklch(0.7_0.2_40)] opacity-40 blur-3xl" />
          <h2 className="relative text-3xl font-semibold tracking-tight text-balance sm:text-5xl">
            Udělej první krok. Tvoji fanoušci už čekají.
          </h2>
          <p className="relative mx-auto mt-4 max-w-xl text-white/70">
            Založení stránky zabere dvě minuty a nic nestojí.
          </p>
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/signup?next=/studio/onboarding"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 font-semibold text-[#14111f] transition-transform hover:scale-[1.02]"
            >
              Začít tvořit <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/explore"
              className="inline-flex h-12 items-center rounded-full border border-white/20 px-6 font-semibold text-white transition-colors hover:bg-white/10"
            >
              Procházet tvůrce
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
