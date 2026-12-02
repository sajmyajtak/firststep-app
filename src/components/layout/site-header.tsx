import { and, eq } from "drizzle-orm";
import { Gift, LayoutGrid, MessageSquare, Users, Wallet } from "lucide-react";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { notifications } from "@/lib/db/schema";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { getBalance } from "@/lib/wallet";
import { Logo } from "./logo";
import { NavLink } from "./nav-link";
import { UserMenu } from "./user-menu";

/** `tone="night"` renders the header on the dark brand band (landing page). */
export async function SiteHeader({ tone = "light" }: { tone?: "light" | "night" }) {
  const user = await getCurrentUser();
  const [unread, balance] = user
    ? await Promise.all([
        db.$count(notifications, and(eq(notifications.userId, user.id), eq(notifications.isRead, false))),
        getBalance(user.id),
      ])
    : [0, 0];
  const night = tone === "night";

  const navCls = cn(
    "rounded-full px-3.5 py-2 text-sm font-medium transition-colors",
    night ? "text-on-night-2 hover:bg-white/10 hover:text-on-night" : "text-muted-fg hover:bg-muted hover:text-fg",
  );
  const active = night ? "text-on-night bg-white/10" : "text-fg bg-muted";

  return (
    <>
      <header
        className={cn(
          "top-0 z-40",
          night
            ? "absolute inset-x-0 text-on-night"
            : "sticky border-b border-border/60 bg-bg/75 backdrop-blur-xl supports-[backdrop-filter]:bg-bg/60",
        )}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:h-20 sm:px-6">
          <Logo href={user ? "/prehled" : "/"} />
          <nav className="ml-4 hidden items-center gap-1 md:flex">
            {user && (
              <NavLink href="/prehled" className={navCls} activeClassName={active}>
                Přehled
              </NavLink>
            )}
            <NavLink href="/nabidky" className={navCls} activeClassName={active}>
              Bonusy
            </NavLink>
            {user ? (
              <>
                <NavLink href="/moje-vyzvy" className={navCls} activeClassName={active}>
                  Moje výzvy
                </NavLink>
                <NavLink href="/moje-kody" className={navCls} activeClassName={active}>
                  Moje kódy
                </NavLink>
                <NavLink href="/propojit" className={navCls} activeClassName={active}>
                  Moje platby
                </NavLink>
              </>
            ) : (
              <>
                <Link href="/#jak-to-funguje" className={navCls}>
                  Jak to funguje
                </Link>
                <Link href="/podpora" className={navCls}>
                  Podpora
                </Link>
              </>
            )}
          </nav>

          <div className="ml-auto flex items-center gap-1.5">
            {user ? (
              <>
                <Link
                  href="/penezenka"
                  className={cn(
                    "inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-sm font-semibold transition-transform active:scale-95",
                    night ? "bg-white/10 text-on-night" : "bg-night text-on-night",
                  )}
                >
                  <Wallet className="size-4 opacity-80" />
                  <span className="tabular-nums">{formatMoney(balance)}</span>
                </Link>
                <Link
                  href="/zpravy"
                  className={cn(
                    "relative hidden size-10 place-items-center rounded-full transition-colors sm:grid",
                    night ? "text-on-night-2 hover:bg-white/10" : "text-muted-fg hover:bg-muted hover:text-fg",
                  )}
                  aria-label="Zprávy"
                >
                  <MessageSquare className="size-5" />
                  {unread > 0 && (
                    <span className="absolute top-1 right-1 grid h-4 min-w-4 place-items-center rounded-full bg-action px-1 text-[10px] font-bold text-action-fg ring-2 ring-bg">
                      {unread > 9 ? "9+" : unread}
                    </span>
                  )}
                </Link>
                <UserMenu user={{ name: user.name, email: user.email, avatarUrl: user.avatarUrl }} isAdmin={user.role === "admin"} />
              </>
            ) : (
              <>
                <ButtonLink href="/login" variant={night ? "on-night" : "ghost"} size="sm" className="hidden sm:inline-flex">
                  Přihlásit se
                </ButtonLink>
                <ButtonLink href="/signup" size="sm">
                  Začít zdarma
                </ButtonLink>
              </>
            )}
          </div>
        </div>
      </header>

      {user && (
        <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border/60 bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
          <div className="mx-auto grid h-16 max-w-md grid-cols-5">
            {[
              { href: "/prehled", label: "Přehled", icon: LayoutGrid },
              { href: "/nabidky", label: "Bonusy", icon: Gift },
              { href: "/zpravy", label: "Zprávy", icon: MessageSquare, count: unread },
              { href: "/pozvi-pratele", label: "Pozvánky", icon: Users },
              { href: "/penezenka", label: "Peněženka", icon: Wallet },
            ].map((i) => (
              <NavLink
                key={i.href}
                href={i.href}
                className="flex flex-col items-center justify-center gap-1 text-[10.5px] font-medium text-muted-fg transition-colors"
                activeClassName="text-fg [&_.nav-pill]:bg-brand-soft"
              >
                <span className="nav-pill relative grid h-7 w-12 place-items-center rounded-full transition-colors">
                  <i.icon className="size-5" />
                  {i.count ? (
                    <span className="absolute -top-1 right-1 grid h-4 min-w-4 place-items-center rounded-full bg-action px-1 text-[10px] font-bold text-action-fg">
                      {i.count > 9 ? "9+" : i.count}
                    </span>
                  ) : null}
                </span>
                {i.label}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </>
  );
}
