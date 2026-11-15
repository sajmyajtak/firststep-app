import { and, eq } from "drizzle-orm";
import { Bell, Gift, LayoutGrid, ListChecks, Wallet } from "lucide-react";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { notifications } from "@/lib/db/schema";
import { formatMoney } from "@/lib/format";
import { getBalance } from "@/lib/wallet";
import { Logo } from "./logo";
import { NavLink } from "./nav-link";
import { UserMenu } from "./user-menu";

export async function SiteHeader() {
  const user = await getCurrentUser();
  const [unread, balance] = user
    ? await Promise.all([
        db.$count(notifications, and(eq(notifications.userId, user.id), eq(notifications.isRead, false))),
        getBalance(user.id),
      ])
    : [0, 0];

  const navCls =
    "rounded-full px-3.5 py-2 text-sm font-medium text-muted-fg transition-colors hover:text-fg hover:bg-muted";

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border/60 bg-bg/75 backdrop-blur-xl supports-[backdrop-filter]:bg-bg/60">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Logo href={user ? "/prehled" : "/"} />
          <nav className="ml-4 hidden items-center gap-1 md:flex">
            {user && (
              <NavLink href="/prehled" className={navCls} activeClassName="text-fg bg-muted">
                Přehled
              </NavLink>
            )}
            <NavLink href="/nabidky" className={navCls} activeClassName="text-fg bg-muted">
              Nabídky
            </NavLink>
            {user ? (
              <>
                <NavLink href="/moje-vyzvy" className={navCls} activeClassName="text-fg bg-muted">
                  Moje výzvy
                </NavLink>
                <NavLink href="/pozvi-pratele" className={navCls} activeClassName="text-fg bg-muted">
                  Pozvi přátele
                </NavLink>
              </>
            ) : (
              <Link href="/#jak-to-funguje" className={navCls}>
                Jak to funguje
              </Link>
            )}
          </nav>

          <div className="ml-auto flex items-center gap-1.5">
            {user ? (
              <>
                <Link
                  href="/penezenka"
                  className="inline-flex h-9 items-center gap-2 rounded-full bg-brand-soft px-3.5 text-sm font-semibold text-money transition-transform active:scale-95"
                >
                  <Wallet className="size-4" />
                  <span className="tabular-nums">{formatMoney(balance)}</span>
                </Link>
                <Link
                  href="/oznameni"
                  className="relative grid size-10 place-items-center rounded-full text-muted-fg transition-colors hover:bg-muted hover:text-fg"
                  aria-label="Oznámení"
                >
                  <Bell className="size-5" />
                  {unread > 0 && (
                    <span className="absolute top-1 right-1 grid h-4 min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-semibold text-white ring-2 ring-bg">
                      {unread > 9 ? "9+" : unread}
                    </span>
                  )}
                </Link>
                <UserMenu user={{ name: user.name, email: user.email, avatarUrl: user.avatarUrl }} isAdmin={user.role === "admin"} />
              </>
            ) : (
              <>
                <ButtonLink href="/login" variant="ghost" size="sm">
                  Přihlásit se
                </ButtonLink>
                <ButtonLink href="/signup" variant="ink" size="sm">
                  Začít vydělávat
                </ButtonLink>
              </>
            )}
          </div>
        </div>
      </header>

      {user && (
        <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border/60 bg-bg/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
          <div className="mx-auto grid h-16 max-w-md grid-cols-4">
            {[
              { href: "/prehled", label: "Přehled", icon: LayoutGrid },
              { href: "/nabidky", label: "Nabídky", icon: Gift },
              { href: "/moje-vyzvy", label: "Výzvy", icon: ListChecks },
              { href: "/penezenka", label: "Peněženka", icon: Wallet },
            ].map((i) => (
              <NavLink
                key={i.href}
                href={i.href}
                className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-fg transition-colors"
                activeClassName="text-brand"
              >
                <i.icon className="size-5" />
                {i.label}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </>
  );
}
