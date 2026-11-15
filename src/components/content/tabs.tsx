import Link from "next/link";
import { cn } from "@/lib/utils";

export function Tabs({
  items,
  active,
  className,
}: {
  items: { id: string; label: string; href: string; count?: number }[];
  active: string;
  className?: string;
}) {
  return (
    <div className={cn("scrollbar-none flex gap-1 overflow-x-auto border-b border-border", className)}>
      {items.map((t) => (
        <Link
          key={t.id}
          href={t.href}
          scroll={false}
          className={cn(
            "relative shrink-0 px-4 py-3 text-sm font-medium text-muted-fg transition-colors hover:text-fg",
            active === t.id && "text-fg after:absolute after:inset-x-3 after:bottom-[-1px] after:h-0.5 after:rounded-full after:bg-fg",
          )}
        >
          {t.label}
          {t.count != null && <span className="ml-1.5 text-xs text-muted-fg">{t.count}</span>}
        </Link>
      ))}
    </div>
  );
}
