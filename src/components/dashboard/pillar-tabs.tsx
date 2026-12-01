"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PillarTabs({ tabs, initial }: { tabs: { id: string; label: string; count: number; content: ReactNode }[]; initial?: string }) {
  const [active, setActive] = useState(initial ?? tabs[0]?.id);
  return (
    <div>
      <div role="tablist" className="grid grid-cols-3 gap-1 rounded-full bg-muted p-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={active === t.id}
            onClick={() => setActive(t.id)}
            className={cn(
              "flex h-10 items-center justify-center gap-1.5 rounded-full text-sm font-semibold text-muted-fg transition-all",
              active === t.id && "bg-card text-fg shadow-sm",
            )}
          >
            {t.label}
            {t.count > 0 && (
              <span className={cn("rounded-full px-1.5 text-[11px]", active === t.id ? "bg-action text-action-fg" : "bg-card")}>{t.count}</span>
            )}
          </button>
        ))}
      </div>
      {tabs.map((t) => (
        <div key={t.id} role="tabpanel" hidden={active !== t.id} className="mt-4">
          {t.content}
        </div>
      ))}
    </div>
  );
}
