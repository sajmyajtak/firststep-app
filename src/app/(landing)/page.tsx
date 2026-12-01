import { eq, sql } from "drizzle-orm";
import { ArrowRight, BadgeCheck, CheckCircle2, Eye, FileSpreadsheet, Gift, Lock, ShieldCheck, Sparkles, Star, Users } from "lucide-react";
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
  banks: "Platíš bance za vedení účtu? Založ si účet zdarma a já ti k tomu pošlu odměnu.",
  invest: "Peníze na běžném účtu ztrácí hodnotu. Spořicí účet nebo ETF je pro tebe nechá pracovat.",
  energy: "Záloha za elektřinu ti letos stoupla. Mám porovnat dodavatele?",
  telco: "Za mobil platíš víc než je běžné. Přenes číslo a vezmi si odměnu.",
  insurance: "Na cesty bez pojištění? Celoroční stojí pár stovek a kryje i drahé ošetření.",
  shopping: "Z nákupů se ti může část vracet. Stačí jednou nastavit cashback.",
  apps: "Máš víc předplatných, než stíháš sledovat. Zkus jiné a dostaň odměnu.",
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
      best: best ? { title: best.title, reward: `+${formatMoney(best.reward)}`, slug: best.slug } : null,
    };
  });
  const mockTips = [
    { title: "Elektřina ti zdražila?", sub: "Porovnám dodavatele za tebe", reward: "+800 Kč" },
    { title: "Jezdíš bez pojištění?", sub: "Celoroční cestovní za pár stovek", reward: "+200 Kč" },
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
              Odměny jako hra
              <span className="h-1.5 w-14 overflow-hidden rounded-full bg-white/20">
                <span className="block h-full w-2/3 rounded-full bg-action" />
              </span>
            </span>
            <h1 className="mt-6 text-5xl leading-[1.02] font-bold tracking-[-0.03em] text-balance sm:text-6xl">
              Dostaň zaplaceno za chytřejší finance
            </h1>
            <p className="mt-5 max-w-md text-lg text-on-night-2">
              Hlídám tvoje výdaje, hledám levnější varianty a za každou splněnou výzvu ti pošlu skutečné peníze.
            </p>
          </div>

          <div className="relative mx-auto animate-fade-up [animation-delay:120ms]">
            <PhoneMockup tips={mockTips} />
            <span className="absolute top-[92px] -left-24 z-20 hidden animate-float items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[oklch(0.24_0.06_178)] shadow-[var(--shadow-lift)] sm:inline-flex">
              <Sparkles className="size-4 text-brand" /> LVL 3 · Lovec odměn
            </span>
            <span className="absolute -right-10 bottom-28 z-20 hidden animate-float items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[oklch(0.24_0.06_178)] shadow-[var(--shadow-lift)] [animation-delay:-3s] sm:inline-flex">
              <Lock className="size-4 text-brand" /> Nová výzva pro tebe
            </span>
          </div>

          <div className="animate-fade-up [animation-delay:200ms]">
            <p className="text-on-night-2">
              Nahraj výpis z banky a já najdu, kde ti utíkají peníze. Žádné tabulky, žádné počítání — ty jen rozhodneš.
            </p>
            <ButtonLink href="/signup" size="lg" className="mt-6">
              Začít zdarma <ArrowRight />
            </ButtonLink>
            <ul className="mt-8 flex flex-col gap-3 border-t border-white/15 pt-6 text-sm">
              <li className="flex items-center gap-2.5">
                <Users className="size-4 text-action" /> Už {formatNumber(userCount)} lidí sbírá odměny
              </li>
              <li className="flex items-center gap-2.5">
                <Star className="size-4 text-action" /> {formatMoney(paid?.sum ?? 0)} vyplaceno na odměnách
              </li>
              <li className="flex items-center gap-2.5">
                <ShieldCheck className="size-4 text-action" /> Výpis jen čtu, smažeš ho kdykoliv
              </li>
            </ul>
          </div>
        </div>

        {/* partners marquee */}
        <div className="relative border-t border-white/10 bg-white/[0.04] py-6">
          <p className="mx-auto mb-4 max-w-6xl px-4 text-xs font-bold tracking-widest text-on-night-2 uppercase sm:px-6">
            Odměny od partnerů jako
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
          <h2 className="max-w-2xl text-4xl leading-tight font-bold tracking-tight sm:text-5xl">Ukaž, co platíš. Zbytek je na mně.</h2>
          <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
            {[
              { icon: FileSpreadsheet, t: "Nahraj výpis", d: "CSV z internetového bankovnictví za poslední měsíce. Funguje s každou bankou." },
              { icon: Eye, t: "Najdu, co nesedí", d: "Pravidelné platby, zdražení, poplatky bance a pojištění, které ti chybí." },
              { icon: Gift, t: "Pošlu jen to, co dává smysl", d: "Tip jako otázku. Když se ti líbí, splníš výzvu a odměna přistane v peněžence." },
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
          <h2 className="max-w-xl text-4xl leading-tight font-bold tracking-tight sm:text-5xl">Odměny, které opravdu chodí</h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { v: formatNumber(userCount), k: "registrovaných uživatelů" },
              { v: formatMoney(paid?.sum ?? 0), k: "vyplaceno na odměnách" },
              { v: formatNumber(approved), k: "splněných výzev" },
              { v: formatMoney(available.sum), k: `čeká v ${available.count} nabídkách` },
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
              { icon: CheckCircle2, t: "Každá nabídka je otázka", d: "Můžeš ji odmítnout. Sám za tebe nic neudělám." },
              { icon: ShieldCheck, t: "Zdarma a bez závazků", d: "Platí mi partneři za nové zákazníky, ty nikdy." },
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
              „StreamFlix ti od tohoto měsíce účtuje 299 Kč místo 259 Kč. Ukázat levnější varianty?“
            </blockquote>
            <h2 className="mt-8 text-4xl leading-tight font-bold tracking-tight sm:text-5xl">Vyber výzvu, odměna přistane v peněžence</h2>
            <p className="mt-4 max-w-md text-on-night-2">
              {formatMoney(available.sum)} čeká v {available.count} nabídkách — od nového účtu přes tarif až po pojištění.
            </p>
            <Link href="/nabidky" className="mt-6 inline-flex items-center gap-1.5 font-semibold hover:underline">
              Všechny nabídky <ArrowRight className="size-4" />
            </Link>
          </div>
          <ChallengeTiles tiles={tiles} />
        </div>
      </section>

      {/* REFERRAL */}
      <section className="bg-night-2 text-on-night">
        <div className="mx-auto grid grid-cols-1 max-w-6xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <h2 className="text-4xl leading-tight font-bold tracking-tight sm:text-5xl">Pozvi kamaráda, oba vyděláte</h2>
            <p className="mt-4 max-w-lg text-on-night-2">
              Kamarád se zaregistruje přes tvůj odkaz, splní první výzvu a oba dostanete {formatMoney(REFERRAL_BONUS)} do peněženky.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-2 text-sm font-semibold">
              <span className="rounded-full bg-white px-4 py-2 text-night">Ty +{formatMoney(REFERRAL_BONUS)}</span>
              <span className="text-on-night-2">+</span>
              <span className="rounded-full bg-white px-4 py-2 text-night">Kámoš +{formatMoney(REFERRAL_BONUS)}</span>
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/signup" size="lg">
                Získat odkaz pro pozvání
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
              { q: "Proč je aplikace zdarma, když mi ještě platí?", a: "Partneři (banky, operátoři, energetické firmy, pojišťovny) nám platí provizi, když si vybereš jejich nabídku. Velkou část posíláme tobě jako odměnu." },
              { q: "Kdy dostanu odměnu?", a: "Jakmile partner potvrdí, že jsi splnil(a) podmínky. U každé nabídky vidíš obvyklou dobu ověření — u bank to bývá 30–60 dní." },
              { q: "Co dělá nahraný výpis z banky?", a: "Projdu platby, roztřídím je, najdu pravidelné platby a zdražení a navrhnu tipy. Data neposílám nikam dál a jedním tlačítkem je smažeš." },
              { q: "Jak si peníze vyberu?", a: `Aktivuj peněženku zadáním čísla účtu. Výběr je možný od ${formatMoney(MIN_PAYOUT)}, peníze přijdou obvykle do 2 pracovních dnů.` },
              { q: "Kdo se může zapojit do pozvánek?", a: "Kdokoli s novým účtem, který se zaregistruje přes tvůj odkaz nebo kód. Bonus přijde oběma po jeho první schválené výzvě." },
              { q: "Musím každou nabídku přijmout?", a: "Ne. Každý tip je otázka — klikni na „Nezajímá mě“ a už ti ho nenabídnu." },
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
