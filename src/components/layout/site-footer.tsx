import Link from "next/link";
import { Logo } from "./logo";

export function SiteFooter() {
  const col = [
    { h: "Aplikace", l: [["/nabidky", "Nabídky s odměnou"], ["/propojit", "Moje platby"], ["/pozvi-pratele", "Pozvat kamaráda"], ["/penezenka", "Peněženka"]] },
    { h: "Podpora", l: [["/podpora", "Centrum podpory"], ["/podpora#jak-na-to", "Jak na to"], ["/podpora#faq", "Časté otázky"], ["/podpora#kontakt", "Kontakt"]] },
    { h: "Pro firmy", l: [["/podpora#partneri", "Staňte se partnerem"], ["/podpora#postback", "Napojení (postback)"]] },
  ] as const;
  return (
    <footer className="bg-night-2 pb-24 text-on-night md:pb-0">
      <div className="mx-auto grid grid-cols-1 max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 font-semibold">Odměny za první kroky.</p>
          <p className="mt-1 max-w-xs text-sm text-on-night-2">Hlídám tvoje výdaje, hledám lepší nabídky a posílám odměny.</p>
        </div>
        {col.map((c) => (
          <div key={c.h}>
            <h4 className="text-sm font-bold">{c.h}</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-on-night-2">
              {c.l.map(([href, label]) => (
                <li key={href}>
                  <Link className="hover:text-on-night" href={href}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-xs text-on-night-2 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} FirstStep. Používání je zdarma, odměny platí partneři.</p>
          <div className="flex gap-5">
            <Link href="/podminky" className="hover:text-on-night">
              Podmínky
            </Link>
            <Link href="/podpora#soukromi" className="hover:text-on-night">
              Ochrana údajů
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
