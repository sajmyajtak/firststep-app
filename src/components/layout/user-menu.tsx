"use client";

import { CreditCard, LayoutDashboard, LogOut, Settings, Sparkles, User } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { logoutAction } from "@/actions/auth";
import { Avatar } from "@/components/ui/avatar";
import { ThemeToggle } from "./theme-toggle";

export function UserMenu({
  user,
  creatorSlug,
}: {
  user: { name: string; email: string; avatarUrl: string | null };
  creatorSlug: string | null;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const item =
    "flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-fg transition-colors hover:bg-muted [&_svg]:size-4 [&_svg]:text-muted-fg";

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="rounded-full transition-transform active:scale-95"
      >
        <Avatar src={user.avatarUrl} name={user.name} size="sm" />
        <span className="sr-only">Uživatelské menu</span>
      </button>
      {open && (
        <div
          role="menu"
          className="animate-fade-up absolute right-0 z-50 mt-2 w-64 origin-top-right rounded-2xl border border-border bg-card p-1.5 shadow-[var(--shadow-lift)] [animation-duration:0.18s]"
          onClick={(e) => {
            if ((e.target as HTMLElement).closest("a")) setOpen(false);
          }}
        >
          <div className="flex items-center gap-3 px-3 py-2.5">
            <Avatar src={user.avatarUrl} name={user.name} size="md" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{user.name}</p>
              <p className="truncate text-xs text-muted-fg">{user.email}</p>
            </div>
          </div>
          <div className="my-1 h-px bg-border" />
          {creatorSlug ? (
            <>
              <Link href="/studio" className={item}>
                <LayoutDashboard /> Studio tvůrce
              </Link>
              <Link href={`/${creatorSlug}`} className={item}>
                <User /> Moje stránka
              </Link>
            </>
          ) : (
            <Link href="/studio/onboarding" className={item}>
              <Sparkles /> Začít tvořit
            </Link>
          )}
          <Link href="/memberships" className={item}>
            <CreditCard /> Moje členství
          </Link>
          <Link href="/settings" className={item}>
            <Settings /> Nastavení
          </Link>
          <div className="my-1 h-px bg-border" />
          <div className="flex items-center justify-between px-3 py-1.5">
            <span className="text-sm text-muted-fg">Motiv</span>
            <ThemeToggle />
          </div>
          <div className="my-1 h-px bg-border" />
          <form action={logoutAction}>
            <button type="submit" className={item + " w-full"}>
              <LogOut /> Odhlásit se
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
