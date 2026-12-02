import { BookOpen, Building2, HelpCircle, Mail, Plug, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { MIN_PAYOUT, REFERRAL_BONUS, WALLET_ACTIVATION_BONUS } from "@/lib/constants";
import { formatMoney } from "@/lib/format";

export const metadata: Metadata = { title: "Podpora" };

const FAQ: { id?: string; q: string; a: string }[] = [
  { q: "Odkud se bonus bere?", a: "Banky a další služby mají programy „doporuč a získej“: kdo se zaregistruje přes doporučení, dostane bonus. Ten posílá přímo služba. U části programů přidáváme bonus i od nás z provize, kterou nám partner platí. Ty nikdy nic neplatíš." },
  { q: "Kdy dostanu bonus?", a: "Bonus od služby podle jejích podmínek, u bank obvykle 30–60 dní po splnění (např. po prvních platbách kartou). Bonus od nás přistane v peněžence po potvrzení partnerem." },
  { id: "kody", q: "Jak fungují kódy od komunity?", a: "U programů, kde to podmínky služby dovolují, sdílí lidé svoje doporučovací kódy. Nováčci je dostávají po řadě, aby se bonusy rozdělily férově. Když kód nefunguje, nahlas ho a hned dostaneš jiný; kód, který nahlásí tři lidé, se skryje. Svůj kód přidáš v sekci Moje kódy." },
  { q: "Proč mi registraci zamítli?", a: "Nejčastěji proto, že jsi u služby už dřív byl(a), nesplnil(a) všechny kroky nebo jsi nezačal(a) přes odkaz s doporučením či bez kódu. Důvod uvidíš v Moje výzvy a můžeš to poslat znovu." },
  { q: "Jak si peníze vyberu?", a: `Aktivuj peněženku zadáním čísla účtu (za aktivaci dostaneš ${formatMoney(WALLET_ACTIVATION_BONUS)}). Výběr je možný od ${formatMoney(MIN_PAYOUT)}.` },
  { id: "pozvanky", q: "Jak fungují pozvánky?", a: `Pošli svůj odkaz nebo kód. Když kamarád splní první výzvu, oba dostanete ${formatMoney(REFERRAL_BONUS)}. Počet pozvaných není omezený, falešné účty ale bonusy ruší.` },
  { q: "Co je denní bonus?", a: "Každý den si můžeš vyzvednout pár korun. Sedmý den v řadě je bonus největší, pak série začíná znovu." },
  { q: "Jak funguje úroveň (LVL)?", a: "Za splněné výzvy, pozvané kamarády, denní bonusy a aktivaci peněženky sbíráš body zkušeností. Úroveň ukazuje, jak ti to jde." },
];

export default function SupportPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="rounded-[2rem] bg-night px-6 py-10 text-on-night sm:px-10">
        <p className="text-sm font-semibold text-action">Podpora</p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight">S čím ti můžu pomoct?</h1>
        <div className="mt-6 flex flex-wrap gap-2 text-sm font-semibold">
          {[
            ["#jak-na-to", "Jak na to"],
            ["#faq", "Časté otázky"],
            ["#soukromi", "Ochrana údajů"],
            ["#kontakt", "Kontakt"],
            ["#partneri", "Pro partnery"],
          ].map(([href, l]) => (
            <a key={href} href={href} className="rounded-full bg-white/10 px-4 py-2 hover:bg-white/15">
              {l}
            </a>
          ))}
        </div>
      </div>

      <section id="jak-na-to" className="mt-12 scroll-mt-24">
        <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <BookOpen className="size-6 text-brand" /> Jak na to
        </h2>
        <ol className="mt-5 grid gap-3 sm:grid-cols-2">
          {[
            ["Vyber si nabídku", "V Přehledu nebo v Nabídkách. U každé vidíš odměnu, kroky a dobu ověření."],
            ["Klikni na Začít", "Otevře se stránka partnera. Dokonči vše přes tento odkaz, jinak odměnu nemusíme dostat."],
            ["Potvrď splnění", "Na stránce nabídky klikni na „Mám splněno“ a případně přilož snímek obrazovky."],
            ["Vyber si peníze", "Po ověření se odměna připíše do peněženky. Odtud si ji pošleš na účet."],
          ].map(([t, d], i) => (
            <li key={t}>
              <Card className="h-full p-5">
                <span className="grid size-8 place-items-center rounded-full bg-action text-sm font-bold text-action-fg">{i + 1}</span>
                <p className="mt-3 font-semibold">{t}</p>
                <p className="mt-1 text-sm text-muted-fg">{d}</p>
              </Card>
            </li>
          ))}
        </ol>
      </section>

      <section id="faq" className="mt-12 scroll-mt-24">
        <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <HelpCircle className="size-6 text-brand" /> Časté otázky
        </h2>
        <div className="mt-5 divide-y divide-border rounded-3xl border border-border bg-card">
          {FAQ.map((f) => (
            <details key={f.q} id={f.id} className="group scroll-mt-24 px-6 py-5 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                {f.q}
                <span className="text-2xl leading-none font-light text-muted-fg transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-muted-fg">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section id="soukromi" className="mt-12 scroll-mt-24">
        <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ShieldCheck className="size-6 text-brand" /> Ochrana údajů
        </h2>
        <Card className="mt-5 p-6 text-sm leading-relaxed text-muted-fg">
          Ukládáme jen to, co aplikace potřebuje: jméno, e-mail, historii výzev, nahrané snímky, číslo účtu pro výplaty a —
          pokud ho nahraješ — výpis plateb (datum, částka, protistrana, popis). Výpis používáme jen k tipům pro tebe a smažeš
          ho v Moje platby. Partnerům předáváme pouze anonymní identifikátor kliknutí. Účet smažeš v{" "}
          <Link href="/nastaveni" className="font-medium text-brand hover:underline">
            Nastavení
          </Link>
          .
        </Card>
      </section>

      <div className="mt-12 grid gap-4 sm:grid-cols-2">
        <section id="kontakt" className="scroll-mt-24">
          <Card className="h-full p-6">
            <Mail className="size-6 text-brand" />
            <h2 className="mt-3 text-lg font-bold">Kontakt</h2>
            <p className="mt-1 text-sm text-muted-fg">Napiš nám a ozveme se do 2 pracovních dnů.</p>
            <a href="mailto:podpora@example.com" className="mt-3 inline-block font-semibold text-brand hover:underline">
              podpora@example.com
            </a>
          </Card>
        </section>
        <section id="partneri" className="scroll-mt-24">
          <Card className="h-full p-6">
            <Building2 className="size-6 text-brand" />
            <h2 className="mt-3 text-lg font-bold">Pro partnery</h2>
            <p className="mt-1 text-sm text-muted-fg">
              Banky, operátoři, pojišťovny a e-shopy: přivedeme vám nové zákazníky a platíte jen za skutečné konverze.
            </p>
            <p id="postback" className="mt-3 flex items-center gap-1.5 text-sm text-muted-fg">
              <Plug className="size-4" /> Potvrzení konverzí přes postback API: <code className="text-xs">/api/postback</code>
            </p>
          </Card>
        </section>
      </div>
    </div>
  );
}
