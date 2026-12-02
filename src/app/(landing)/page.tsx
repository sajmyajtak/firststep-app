import { eq, sql } from "drizzle-orm";
import { ArrowRight, BadgeCheck, Eye, Gift, Lock, ShieldCheck, Sparkles, Star, Ticket, Users } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import QRCode from "qrcode";
import { Suspense } from "react";
import { FlashToast } from "@/components/common/flash-toast";
import { ChallengeTiles } from "@/components/landing/challenge-tiles";
import { PhoneMockup } from "@/components/landing/phone-mockup";
import { PartnerLogo } from "@/components/offers/partner-logo";
import { ButtonLink } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";
import { CATEGORIES, MIN_PAYOUT, REFERRAL_BONUS } from "@/lib/constants";
import { db } from "@/lib/db";
import { claims, partners, transactions, users } from "@/lib/db/schema";
import { formatMoney, formatNumber } from "@/lib/format";
import { getAvailableTotal, getOffers } from "@/lib/offers";

const TILE_MESSAGE: Record<string, string> = {
  banks: "Skoro každá banka platí nováčkům za registraci přes doporučení. Účet zdarma a bonus k tomu.",
  invest: "Brokeři a směnárny dávají za doporučení akcie, ETF nebo krypto zdarma.",
  mobility: "Jízdy i jídlo domů máš s kódem od komunity první týdny levněji.",
  travel: "Kredit na ubytování nebo data v zahraničí jen za registraci přes doporučení.",
  energy: "Přejdi k levnějšímu dodavateli a vezmi si slevu za doporučení.",
  telco: "Operátoři dávají kredit na první fakturu, když přijdeš na doporučení.",
  insurance: "Celoroční cestovní stojí pár stovek a k tomu bonus od nás.",
  shopping: "Kredit na první nákup a cashback z dalších.",
  apps: "Předplatné a aplikace s bonusem za registraci.",
};

export default async function LandingPage() {
  if (await getCurrentUser()) redirect("/prehled");

  const [offers, available, userCount, approved, [paid], partnerList] = await Promise.all([
    getOffers({ sort: "reward", limit: 200 }),
    getAvailableTotal(),
    db.$count(users),
    db.$count(claims, eq(claims.status, "approved")),
    db
      .select({ sum: sql<number>`coalesce(sum(${transactions.amount}), 0)`.mapWith(Number) })
      .from(transactions)
      .where(eq(transactions.type, "reward")),
    db.select().from(partners),
  ]);
  const appUrl = (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const qr = await QRCode.toString(`${appUrl}/signup`, {
    type: "svg",
    margin: 0,
    color: { dark: "#0f2f2a", light: "#ffffff" },
  });
  const tiles = CATEGORIES.map((c) => {
    const list = offers.filter((o) => o.category === c.id);
    const best = list[0];
    return {
      id: c.id,
      label: c.short,
      emoji: c.emoji,
      count: list.length,
      message: TILE_MESSAGE[c.id] ?? "",
      best: best ? { title: best.title, reward: `+${formatMoney(best.reward + best.serviceBonus)}`, slug: best.slug } : null,
    };
  });
  const mockTips = [
    { title: "Účet zdarma + bonus", sub: "Založ účet přes doporučení a 3× zaplať kartou", reward: "+700 Kč" },
    { title: "Kód od komunity", sub: "Sleva na první jízdy po městě", reward: "+150 Kč" },
  ];

  return (
    <>
      <Suspense>
        <FlashToast />
      </Suspense>

      {/* HERO */}
      <section className="relative overflow-hidden bg-night text-on-night">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -top-40 right-[-10%] size-[640px] rounded-full bg-[oklch(0.45_0.1_170)] opacity-40 blur-[120px]" />
          <div className="absolute bottom-[-20%] left-[-10%] size-[520px] rounded-full bg-action opacity-10 blur-[120px]" />
        </div>
        <div className="relative mx-auto grid grid-cols-1 max-w-6xl items-center gap-12 px-4 pt-28 pb-16 sm:px-6 lg:grid-cols-[1.05fr_auto_0.9fr] lg:gap-10 lg:pt-36 lg:pb-24">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-3 rounded-full bg-white/10 py-1.5 pr-4 pl-1.5 text-xs font-semibold">
              <span className="rounded-full bg-action px-2 py-0.5 font-bold text-action-fg">LVL 1</span>
              Bonusy za doporučení
              <span className="h-1.5 w-14 overflow-hidden rounded-full bg-white/20">
                <span className="block h-full w-2/3 rounded-full bg-action" />
              </span>
            </span>
            <h1 className="mt-6 text-5xl leading-[1.02] font-bold tracking-[-0.03em] text-balance sm:text-6xl">
              Založ si účet přes doporučení a vezmi si bonus
            </h1>
            <p className="mt-5 max-w-md text-lg text-on-night-2">
              Banky, investice, aplikace, tarify, jízdy i jídlo domů. Najdu každý program „doporuč a získej“, dám ti platný kód a
              u spousty z nich přidám bonus i od nás.
            </p>
          </div>

          <div className="relative mx-auto animate-fade-up [animation-delay:120ms]">
            <PhoneMockup tips={mockTips} />
            <span className="absolute top-[92px] -left-24 z-20 hidden animate-float items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[oklch(0.24_0.06_178)] shadow-[var(--shadow-lift)] sm:inline-flex">
              <Sparkles className="size-4 text-brand" /> LVL 3 · Lovec odměn
            </span>
            <span className="absolute -right-10 bottom-28 z-20 hidden animate-float items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[oklch(0.24_0.06_178)] shadow-[var(--shadow-lift)] [animation-delay:-3s] sm:inline-flex">
              <Lock className="size-4 text-brand" /> Kód připravený pro tebe
            </span>
          </div>

          <div className="animate-fade-up [animation-delay:200ms]">
            <p className="text-on-night-2">
              Bonus ti pošle přímo banka nebo služba. Já ti řeknu, za co přesně, dám doporučovací kód a pohlídám podmínky.
            </p>
            <ButtonLink href="/signup" size="lg" className="mt-6">
              Začít zdarma <ArrowRight />
            </ButtonLink>
            <ul className="mt-8 flex flex-col gap-3 border-t border-white/15 pt-6 text-sm">
              <li className="flex items-center gap-2.5">
                <Users className="size-4 text-action" /> Už {formatNumber(userCount)} lidí sbírá bonusy
              </li>
              <li className="flex items-center gap-2.5">
                <Star className="size-4 text-action" /> {formatMoney(available.sum)} v bonusech čeká v {available.count} programech
              </li>
              <li className="flex items-center gap-2.5">
                <ShieldCheck className="size-4 text-action" /> Zdarma, bez závazků a bez placených kódů
              </li>
            </ul>
          </div>
        </div>

        {/* partners marquee */}
        <div className="relative border-t border-white/10 bg-white/[0.04] py-6">
          <p className="mx-auto mb-4 max-w-6xl px-4 text-xs font-bold tracking-widest text-on-night-2 uppercase sm:px-6">
            Bonusy za doporučení od
          </p>
          <div className="overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
            <div className="flex w-max animate-marquee gap-3">
              {[...partnerList, ...partnerList].map((p, i) => (
                <span key={`${p.id}-${i}`} className="flex items-center gap-2.5 rounded-2xl bg-white px-4 py-2.5 text-sm font-semibold text-[oklch(0.24_0.06_178)]">
                  <PartnerLogo partner={p} size="sm" className="size-7 rounded-lg text-xs" />
                  {p.name}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* HOW */}
      <section id="jak-to-funguje" className="scroll-mt-20 bg-night text-on-night">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <h2 className="max-w-2xl text-4xl leading-tight font-bold tracking-tight sm:text-5xl">Bonus za registraci ve třech krocích</h2>
          <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
            {[
              { icon: Eye, t: "Vyber program", d: "Banky, investice, aplikace, tarify i jídlo. U každého vidíš, kolik dostaneš, od koho a za co." },
              { icon: Ticket, t: "Zaregistruj se s kódem", d: "Otevři službu přes odkaz s doporučením nebo zadej kód — oficiální, nebo od komunity." },
              { icon: Gift, t: "Splň podmínky a ber bonus", d: "Bonus od služby ti pošle přímo ona. Ten od nás přistane v peněžence, jakmile partner registraci potvrdí." },
            ].map((s, i) => (
              <div key={s.t} className="rounded-3xl border border-white/10 bg-white/[0.06] p-6">
                <div className="flex items-center justify-between">
                  <span className="grid size-11 place-items-center rounded-2xl bg-action text-action-fg">
                    <s.icon className="size-5" />
                  </span>
                  <span className="font-mono text-sm text-on-night-2">0{i + 1}</span>
                </div>
                <h3 className="mt-5 text-xl font-bold">{s.t}</h3>
                <p className="mt-2 text-on-night-2">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* NUMBERS */}
      <section className="bg-bg-subtle">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <h2 className="max-w-xl text-4xl leading-tight font-bold tracking-tight sm:text-5xl">Bonusy, které opravdu chodí</h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { v: formatNumber(userCount), k: "registrovaných uživatelů" },
              { v: formatMoney(paid?.sum ?? 0), k: "vyplaceno na bonusech od nás" },
              { v: formatNumber(approved), k: "potvrzených registrací" },
              { v: formatMoney(available.sum), k: `v bonusech čeká v ${available.count} programech` },
            ].map((s) => (
              <div key={s.k} className="border-t-2 border-brand pt-4">
                <p className="text-4xl font-bold tracking-tight">{s.v}</p>
                <p className="mt-1 text-sm text-muted-fg">{s.k}</p>
              </div>
            ))}
          </div>
          <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-3">
            {[
              { icon: BadgeCheck, t: "Skutečné koruny", d: `Žádné body. Od ${formatMoney(MIN_PAYOUT)} si je pošleš na účet.` },
              { icon: Users, t: "Kódy od komunity", d: "Kdo službu už používá, sdílí svůj kód. Nováčci ho dostanou po řadě, férově." },
              { icon: ShieldCheck, t: "Zdarma a bez závazků", d: "Platí nám partneři za nové zákazníky, ty nikdy." },
            ].map((f) => (
              <div key={f.t} className="rounded-3xl bg-card p-6 shadow-[var(--shadow-soft)] ring-1 ring-border">
                <f.icon className="size-6 text-brand" />
                <h3 className="mt-4 font-bold">{f.t}</h3>
                <p className="mt-1 text-sm text-muted-fg">{f.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CHALLENGES */}
      <section className="bg-night text-on-night">
        <div className="mx-auto grid grid-cols-1 max-w-6xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2">
          <div>
            <blockquote className="border-l-2 border-action pl-5 text-xl text-on-night-2">
              „Puls dává za registraci přes doporučení 400 Kč a my přidáme 300 Kč. Chceš kód?“
            </blockquote>
            <h2 className="mt-8 text-4xl leading-tight font-bold tracking-tight sm:text-5xl">Banky jsou jen začátek</h2>
            <p className="mt-4 max-w-md text-on-night-2">
              {formatMoney(available.sum)} v bonusech čeká v {available.count} programech — banky, investice a krypto, jízdy, jídlo,
              ubytování, tarify i energie.
            </p>
            <Link href="/nabidky" className="mt-6 inline-flex items-center gap-1.5 font-semibold hover:underline">
              Všechny bonusy <ArrowRight className="size-4" />
            </Link>
          </div>
          <ChallengeTiles tiles={tiles} />
        </div>
      </section>

      {/* REFERRAL */}
      <section className="bg-night-2 text-on-night">
        <div className="mx-auto grid grid-cols-1 max-w-6xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <h2 className="text-4xl leading-tight font-bold tracking-tight sm:text-5xl">Tvoje doporučení taky vydělávají</h2>
            <p className="mt-4 max-w-lg text-on-night-2">
              Přidej svoje kódy z bank a aplikací, které už používáš — nováčci je dostanou po řadě a bonus za doporučení ti pošle
              služba. A když k nám pozveš kamaráda, oba dostanete {formatMoney(REFERRAL_BONUS)} po jeho první potvrzené registraci.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-2 text-sm font-semibold">
              <span className="rounded-full bg-white px-4 py-2 text-night">Tvůj kód v rotaci</span>
              <span className="text-on-night-2">+</span>
              <span className="rounded-full bg-white px-4 py-2 text-night">Ty i kámoš +{formatMoney(REFERRAL_BONUS)}</span>
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/signup" size="lg">
                Začít sdílet kódy
              </ButtonLink>
              <ButtonLink href="/podpora#pozvanky" size="lg" variant="on-night">
                Jak pozvánky fungují
              </ButtonLink>
            </div>
          </div>
          <div className="mx-auto w-56 rounded-3xl bg-white p-5 text-center shadow-[var(--shadow-lift)]">
            <div className="aspect-square [&_svg]:size-full" dangerouslySetInnerHTML={{ __html: qr }} />
            <p className="mt-3 text-sm font-semibold text-night">Naskenuj a začni na mobilu</p>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-20 bg-night text-on-night">
        <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
          <h2 className="text-center text-4xl font-bold tracking-tight sm:text-5xl">Časté otázky</h2>
          <div className="mt-10 divide-y divide-white/15 border-y border-white/15">
            {[
              { q: "Odkud se bonus bere?", a: "Většina bank a služeb má program „doporuč a získej“: když se zaregistruješ přes doporučení, dají ti bonus. Ten ti pošle přímo služba. U části programů přidáváme bonus i od nás z provize, kterou nám partner platí." },
              { q: "Co jsou kódy od komunity?", a: "Lidé, kteří službu už používají, sdílí svoje doporučovací kódy. Nováčkům je dáváme po řadě, aby se bonusy za doporučení rozdělily férově. Když kód nefunguje, nahlas ho a hned dostaneš další." },
              { q: "Kdy dostanu bonus?", a: "Bonus od služby podle jejích podmínek — u bank obvykle 30–60 dní po splnění. Bonus od nás přistane v peněžence, jakmile partner registraci potvrdí." },
              { q: "Můžu sdílet svůj vlastní kód?", a: "Ano, v sekci Moje kódy. Jde to u programů, kde to podmínky služby dovolují — u ostatních používáme jen oficiální kód." },
              { q: "Jak si peníze vyberu?", a: `Aktivuj peněženku zadáním čísla účtu. Výběr je možný od ${formatMoney(MIN_PAYOUT)}, peníze přijdou obvykle do 2 pracovních dnů.` },
              { q: "Chybí tu služba s bonusem za doporučení?", a: "Navrhni ji v sekci Moje kódy nebo dole na stránce Bonusy. Přidáváme nové programy každý týden." },
              { q: "K čemu je nahraný výpis z banky?", a: "Projdu platby a najdu služby, za které platíš víc, než musíš — a k nim programy s bonusem za přechod. Data neposílám nikam dál a jedním tlačítkem je smažeš." },
            ].map((f) => (
              <details key={f.q} className="group py-5 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                  {f.q}
                  <span className="text-2xl leading-none font-light transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 max-w-2xl text-on-night-2">{f.a}</p>
              </details>
            ))}
          </div>
          <p className="mt-8 text-center">
            <Link href="/podpora" className="inline-flex items-center gap-1.5 font-semibold hover:underline">
              Všechny dotazy <ArrowRight className="size-4" />
            </Link>
          </p>
        </div>
      </section>
    </>
  );
}
