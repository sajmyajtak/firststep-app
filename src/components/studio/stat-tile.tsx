import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function StatTile({
  label,
  value,
  delta,
  deltaLabel = "vs minulý měsíc",
  icon: Icon,
}: {
  label: string;
  value: string;
  delta?: number | null;
  deltaLabel?: string;
  icon: LucideIcon;
}) {
  const up = (delta ?? 0) >= 0;
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-fg">{label}</p>
        <span className="grid size-8 place-items-center rounded-xl bg-muted text-muted-fg">
          <Icon className="size-4" />
        </span>
      </div>
      <p className="mt-3 text-3xl font-semibold tracking-tight">{value}</p>
      {delta != null && Number.isFinite(delta) && (
        <p className="mt-1.5 flex items-center gap-1 text-xs text-muted-fg">
          <span
            className={cn(
              "inline-flex items-center gap-0.5 font-semibold",
              up ? "text-success" : "text-danger",
            )}
          >
            {up ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
            {up ? "+" : "−"}
            {Math.abs(Math.round(delta))} %
          </span>
          {deltaLabel}
        </p>
      )}
    </Card>
  );
}
