"use client";

import { Gift, LifeBuoy, Ticket, LineChart, ListChecks, LogOut, MessageSquare, Settings, Shield, Users, Wallet } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { logoutAction } from "@/actions/auth";
import { Avatar } from "@/components/ui/avatar";
import { ThemeToggle } from "./theme-toggle";

export function UserMenu({
  user,
  isAdmin,
}: {
  user: { name: string; email: string; avatarUrl: string | null };
  isAdmin: boolean;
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
          <Link href="/moje-vyzvy" className={item}>
            <ListChecks /> Moje výzvy
          </Link>
          <Link href="/penezenka" className={item}>
            <Wallet /> Peněženka
          </Link>
          <Link href="/nabidky" className={item + " md:hidden"}>
            <Gift /> Bonusy
          </Link>
          <Link href="/pozvi-pratele" className={item}>
            <Users /> Pozvi přátele
          </Link>
          <Link href="/zpravy" className={item}>
            <MessageSquare /> Zprávy
          </Link>
          <Link href="/moje-kody" className={item}>
            <Ticket /> Moje kódy
          </Link>
          <Link href="/propojit" className={item}>
            <LineChart /> Moje platby
          </Link>
          <Link href="/nastaveni" className={item}>
            <Settings /> Nastavení
          </Link>
          <Link href="/podpora" className={item}>
            <LifeBuoy /> Podpora
          </Link>
          {isAdmin && (
            <Link href="/admin" className={item}>
              <Shield /> Administrace
            </Link>
          )}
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
