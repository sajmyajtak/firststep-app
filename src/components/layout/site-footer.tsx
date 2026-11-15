import Link from "next/link";
import { Logo } from "./logo";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border/60 pb-24 md:pb-0">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm text-muted-fg">
            Platforma, kde fanoušci přímo podporují tvůrce, které mají rádi. Měsíčně, férově a bez algoritmů.
          </p>
        </div>
        <div>
          <h4 className="text-sm font-semibold">Pro fanoušky</h4>
          <ul className="mt-3 space-y-2 text-sm text-muted-fg">
            <li><Link className="hover:text-fg" href="/explore">Objevuj tvůrce</Link></li>
            <li><Link className="hover:text-fg" href="/feed">Můj feed</Link></li>
            <li><Link className="hover:text-fg" href="/memberships">Moje členství</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-semibold">Pro tvůrce</h4>
          <ul className="mt-3 space-y-2 text-sm text-muted-fg">
            <li><Link className="hover:text-fg" href="/studio/onboarding">Založit stránku</Link></li>
            <li><Link className="hover:text-fg" href="/studio">Studio</Link></li>
            <li><Link className="hover:text-fg" href="/#jak-to-funguje">Jak to funguje</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-semibold">FirstStep</h4>
          <ul className="mt-3 space-y-2 text-sm text-muted-fg">
            <li><Link className="hover:text-fg" href="/#faq">Časté dotazy</Link></li>
            <li><Link className="hover:text-fg" href="/signup">Registrace</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border/60">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-muted-fg sm:flex-row sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} FirstStep. Vytvořeno s láskou pro tvůrce.</p>
          <p>Ceny jsou uvedeny v Kč včetně DPH.</p>
        </div>
      </div>
    </footer>
  );
}
