import type { Level } from "@/lib/levels";
import { cn } from "@/lib/utils";

/** "LVL 3 · Lovec odměn" with a progress bar towards the next level. */
export function LevelPill({ level, tone = "light", className }: { level: Level; tone?: "light" | "night"; className?: string }) {
  return (
    <div
      className={cn(
        "inline-flex items-center gap-3 rounded-full py-1.5 pr-4 pl-1.5 text-xs font-semibold",
        tone === "night" ? "bg-white/10 text-on-night" : "bg-card text-fg shadow-[var(--shadow-soft)] ring-1 ring-border",
        className,
      )}
      title={level.to ? `${level.xp} / ${level.to} XP` : `${level.xp} XP`}
    >
      <span className="rounded-full bg-action px-2 py-0.5 font-bold text-action-fg">LVL {level.level}</span>
      <span>{level.name}</span>
      <span className={cn("h-1.5 w-16 overflow-hidden rounded-full", tone === "night" ? "bg-white/20" : "bg-muted")}>
        <span className="block h-full rounded-full bg-action" style={{ width: `${Math.round(level.progress * 100)}%` }} />
      </span>
    </div>
  );
}
