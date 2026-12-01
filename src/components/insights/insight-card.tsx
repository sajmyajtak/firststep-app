import { ChevronRight, Lightbulb, ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";
import type { Insight } from "@/lib/insights";
import { cn } from "@/lib/utils";

const ICON = { save: Lightbulb, protect: ShieldCheck, earn: Sparkles };

const czk = (minor: number) =>
  new Intl.NumberFormat("cs-CZ", { style: "currency", currency: "CZK", maximumFractionDigits: 0 }).format(minor / 100);

/** A tip phrased as a question, with the reward of the matching offer. */
export function InsightCard({ insight, className }: { insight: Insight; className?: string }) {
  const Icon = ICON[insight.pillar];
  const body = (
    <>
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
        <Icon className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold leading-snug">{insight.message}</span>
        <span className="mt-0.5 block text-sm text-muted-fg">{insight.body}</span>
        {insight.offer && (
          <span className="mt-2 inline-flex items-center rounded-full bg-action px-2.5 py-0.5 text-xs font-bold text-action-fg">
            +{czk(insight.offer.reward)}
          </span>
        )}
      </span>
      {insight.offer && <ChevronRight className="mt-2 size-5 shrink-0 text-muted-fg" />}
    </>
  );
  const cls = cn("flex items-start gap-4 rounded-3xl border border-border bg-card p-4 shadow-[var(--shadow-soft)] sm:p-5", className);
  return insight.offer ? (
    <Link href={`/nabidky/${insight.offer.slug}`} className={cn(cls, "transition-shadow hover:shadow-[var(--shadow-lift)]")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
