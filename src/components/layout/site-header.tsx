import { and, eq, isNull } from "drizzle-orm";
import { Bell, Compass, Home, LayoutDashboard, MessageCircle, Search } from "lucide-react";
import Link from "next/link";
import { getCurrentCreator, getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { messages, notifications } from "@/lib/db/schema";
import { ButtonLink } from "@/components/ui/button";
import { Logo } from "./logo";
import { NavLink } from "./nav-link";
import { UserMenu } from "./user-menu";

async function getUnreadCounts(userId: string) {
  const [n, m] = await Promise.all([
    db.$count(notifications, and(eq(notifications.userId, userId), eq(notifications.isRead, false))),
    db.$count(messages, and(eq(messages.recipientId, userId), isNull(messages.readAt))),
  ]);
  return { notifications: n, messages: m };
}

function CountDot({ count }: { count: number }) {
  if (!count) return null;
  return (
    <span className="absolute -top-0.5 -right-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-semibold text-white ring-2 ring-bg">
      {count > 9 ? "9+" : count}
    </span>
  );
}

export async function SiteHeader() {
  const user = await getCurrentUser();
  const creator = user ? await getCurrentCreator() : null;
  const counts = user ? await getUnreadCounts(user.id) : null;

  const navCls =
    "rounded-full px-3.5 py-2 text-sm font-medium text-muted-fg transition-colors hover:text-fg hover:bg-muted";
  const iconBtn =
    "relative grid size-10 place-items-center rounded-full text-muted-fg transition-colors hover:bg-muted hover:text-fg [&_svg]:size-5";

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border/60 bg-bg/75 backdrop-blur-xl supports-[backdrop-filter]:bg-bg/60">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
          <Logo href={user ? "/feed" : "/"} />
          <nav className="ml-4 hidden items-center gap-1 md:flex">
            {user && (
              <NavLink href="/feed" className={navCls} activeClassName="text-fg bg-muted">
                Můj feed
              </NavLink>
            )}
            <NavLink href="/explore" className={navCls} activeClassName="text-fg bg-muted">
              Objevuj
            </NavLink>
            {creator && (
              <NavLink href="/studio" className={navCls} activeClassName="text-fg bg-muted">
                Studio
              </NavLink>
            )}
          </nav>

          <form action="/explore" className="relative ml-auto hidden w-full max-w-xs lg:block">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-fg" />
            <input
              name="q"
              placeholder="Hledej tvůrce…"
              className="h-10 w-full rounded-full border border-transparent bg-muted pr-4 pl-10 text-sm transition-colors placeholder:text-muted-fg focus:border-border focus:bg-card focus:outline-none"
            />
          </form>

          <div className="ml-auto flex items-center gap-1 lg:ml-2">
            {user ? (
              <>
                {!creator && (
                  <ButtonLink href="/studio/onboarding" variant="ghost" size="sm" className="hidden sm:inline-flex">
                    Začít tvořit
                  </ButtonLink>
                )}
                <Link href="/explore" className={iconBtn + " lg:hidden"} aria-label="Hledat">
                  <Search />
                </Link>
                <Link href="/messages" className={iconBtn + " hidden sm:grid"} aria-label="Zprávy">
                  <MessageCircle />
                  <CountDot count={counts!.messages} />
                </Link>
                <Link href="/notifications" className={iconBtn} aria-label="Oznámení">
                  <Bell />
                  <CountDot count={counts!.notifications} />
                </Link>
                <div className="ml-1">
                  <UserMenu
                    user={{ name: user.name, email: user.email, avatarUrl: user.avatarUrl }}
                    creatorSlug={creator?.slug ?? null}
                  />
                </div>
              </>
            ) : (
              <>
                <ButtonLink href="/login" variant="ghost" size="sm">
                  Přihlásit se
                </ButtonLink>
                <ButtonLink href="/signup" variant="ink" size="sm">
                  Začít zdarma
                </ButtonLink>
              </>
            )}
          </div>
        </div>
      </header>

      {user && (
        <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border/60 bg-bg/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
          <div className="mx-auto grid h-16 max-w-md grid-cols-4">
            {[
              { href: "/feed", label: "Feed", icon: Home },
              { href: "/explore", label: "Objevuj", icon: Compass },
              { href: creator ? "/studio" : "/studio/onboarding", label: "Studio", icon: LayoutDashboard },
              { href: "/messages", label: "Zprávy", icon: MessageCircle, count: counts!.messages },
            ].map((i) => (
              <NavLink
                key={i.label}
                href={i.href}
                className="relative flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-fg transition-colors"
                activeClassName="text-brand"
              >
                <span className="relative">
                  <i.icon className="size-5" />
                  {i.count ? <CountDot count={i.count} /> : null}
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
