"use client";

import { Building2, ClipboardCheck, Gift, LayoutDashboard, Landmark, Ticket, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function AdminNav({
  pendingClaims,
  pendingPayouts,
  newSuggestions = 0,
}: {
  pendingClaims: number;
  pendingPayouts: number;
  newSuggestions?: number;
}) {
  const pathname = usePathname();
  const items = [
    { href: "/admin", label: "Přehled", icon: LayoutDashboard, exact: true },
    { href: "/admin/vyzvy", label: "Ke schválení", icon: ClipboardCheck, count: pendingClaims },
    { href: "/admin/vyplaty", label: "Výplaty", icon: Landmark, count: pendingPayouts },
    { href: "/admin/nabidky", label: "Nabídky", icon: Gift },
    { href: "/admin/kody", label: "Kódy a návrhy", icon: Ticket, count: newSuggestions },
    { href: "/admin/partneri", label: "Partneři", icon: Building2 },
    { href: "/admin/uzivatele", label: "Uživatelé", icon: Users },
  ];
  const active = (href: string, exact?: boolean) => (exact ? pathname === href : pathname.startsWith(href));
  return (
    <nav className="scrollbar-none -mx-4 flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:gap-0.5 lg:px-0">
      {items.map((i) => (
        <Link
          key={i.href}
          href={i.href}
          className={cn(
            "flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-fg transition-colors hover:bg-muted hover:text-fg",
            active(i.href, i.exact) && "bg-muted text-fg",
          )}
        >
          <i.icon className="size-[18px]" />
          {i.label}
          {i.count ? (
            <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-danger px-1.5 text-[10px] font-semibold text-white">
              {i.count}
            </span>
          ) : null}
        </Link>
      ))}
    </nav>
  );
}
