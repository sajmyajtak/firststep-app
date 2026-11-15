import type { Metadata } from "next";
import { MIN_PAYOUT, REFERRAL_BONUS } from "@/lib/constants";
import { formatMoney } from "@/lib/format";

export const metadata: Metadata = { title: "Podmínky používání" };

export default function TermsPage() {
  const sections = [
    {
      t: "1. O službě",
      d: "FirstStep zprostředkovává nabídky partnerů (banky, dodavatelé energií, operátoři, pojišťovny, e-shopy a další). Za splnění podmínek nabídky vyplácí uživateli odměnu z provize, kterou obdrží od partnera. Používání aplikace je zdarma.",
    },
    {
      t: "2. Nárok na odměnu",
      d: "Nárok vzniká jen tehdy, když uživatel začne nabídku přes odkaz v aplikaci, splní všechny uvedené podmínky a partner splnění potvrdí. Každou nabídku lze splnit jednou. Odměna nenáleží, pokud byl uživatel u partnera zákazníkem již dříve, pokud podmínky nesplnil, nebo při podezření na zneužití.",
    },
    {
      t: "3. Peněženka a výplaty",
      d: `Schválené odměny se připisují do peněženky v aplikaci. Výběr na bankovní účet uživatele je možný od ${formatMoney(MIN_PAYOUT)} a obvykle proběhne do 2 pracovních dnů. Uživatel odpovídá za správnost čísla účtu.`,
    },
    {
      t: "4. Pozvání přátel",
      d: `Pozvaný uživatel i ten, kdo ho pozval, získají bonus ${formatMoney(REFERRAL_BONUS)} poté, co pozvaný splní první výzvu. Vytváření falešných účtů vede ke zrušení bonusů i účtu.`,
    },
    {
      t: "5. Osobní údaje",
      d: "Zpracováváme jen údaje nutné pro provoz služby: jméno, e-mail, historii výzev, nahrané snímky jako důkaz splnění a číslo účtu pro výplaty. Partnerům předáváme pouze anonymní identifikátor kliknutí.",
    },
    {
      t: "6. Zrušení účtu",
      d: "Účet lze kdykoliv smazat v Nastavení. Před smazáním je potřeba vybrat zůstatek v peněžence.",
    },
  ];
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">Podmínky používání</h1>
      <p className="mt-2 rounded-xl bg-[color-mix(in_oklch,var(--warning)_14%,transparent)] px-4 py-3 text-sm">
        Vzorové znění pro demo. Před spuštěním ho nech zkontrolovat právníkem a doplň údaje provozovatele.
      </p>
      <div className="mt-8 flex flex-col gap-6">
        {sections.map((s) => (
          <section key={s.t}>
            <h2 className="font-semibold">{s.t}</h2>
            <p className="mt-1.5 leading-relaxed text-muted-fg">{s.d}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
