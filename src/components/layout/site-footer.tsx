import Link from "next/link";
import { Logo } from "./logo";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border/60 pb-24 md:pb-0">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.6fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm text-muted-fg">
            Odměny za první kroky — nový účet, levnější tarif nebo lepší pojištění. Partneři platí nám, my se dělíme
            s tebou.
          </p>
        </div>
        <div>
          <h4 className="text-sm font-semibold">Aplikace</h4>
          <ul className="mt-3 space-y-2 text-sm text-muted-fg">
            <li><Link className="hover:text-fg" href="/nabidky">Všechny nabídky</Link></li>
            <li><Link className="hover:text-fg" href="/penezenka">Peněženka</Link></li>
            <li><Link className="hover:text-fg" href="/pozvi-pratele">Pozvi přátele</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-semibold">Informace</h4>
          <ul className="mt-3 space-y-2 text-sm text-muted-fg">
            <li><Link className="hover:text-fg" href="/#jak-to-funguje">Jak to funguje</Link></li>
            <li><Link className="hover:text-fg" href="/#faq">Časté dotazy</Link></li>
            <li><Link className="hover:text-fg" href="/podminky">Podmínky</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border/60">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-muted-fg sm:flex-row sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} FirstStep. Používání je zdarma.</p>
          <p>Odměny vyplácíme z provizí, které nám platí partneři.</p>
        </div>
      </div>
    </footer>
  );
}
