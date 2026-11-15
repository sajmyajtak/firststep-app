"use client";

import { FileText, LayoutDashboard, Layers, Palette, Users, Wallet } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/studio", label: "Přehled", icon: LayoutDashboard, exact: true },
  { href: "/studio/posts", label: "Příspěvky", icon: FileText },
  { href: "/studio/tiers", label: "Úrovně", icon: Layers },
  { href: "/studio/members", label: "Členové", icon: Users },
  { href: "/studio/earnings", label: "Příjmy", icon: Wallet },
  { href: "/studio/page", label: "Moje stránka", icon: Palette },
];

export function StudioNav({ variant }: { variant: "sidebar" | "tabs" }) {
  const pathname = usePathname();
  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(href + "/");

  if (variant === "tabs") {
    return (
      <nav className="scrollbar-none -mx-4 flex gap-1 overflow-x-auto px-4">
        {ITEMS.map((i) => (
          <Link
            key={i.href}
            href={i.href}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium text-muted-fg transition-colors",
              isActive(i.href, i.exact) ? "bg-fg text-bg" : "hover:bg-muted",
            )}
          >
            <i.icon className="size-4" />
            {i.label}
          </Link>
        ))}
      </nav>
    );
  }

  return (
    <nav className="flex flex-col gap-0.5">
      {ITEMS.map((i) => (
        <Link
          key={i.href}
          href={i.href}
          className={cn(
            "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-fg transition-colors hover:bg-muted hover:text-fg",
            isActive(i.href, i.exact) && "bg-muted text-fg",
          )}
        >
          <i.icon className="size-[18px]" />
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
