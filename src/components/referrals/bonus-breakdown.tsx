import { cn } from "@/lib/utils";

const czk = (minor: number) =>
  new Intl.NumberFormat("cs-CZ", { style: "currency", currency: "CZK", maximumFractionDigits: 0 }).format(minor / 100);

/** "Bonus až 1 700 Kč" with "od služby 1 500 Kč · od nás 200 Kč". */
export function BonusBreakdown({
  serviceBonus,
  reward,
  partner,
  size = "md",
  className,
}: {
  serviceBonus: number;
  reward: number;
  partner: string;
  size?: "md" | "lg";
  className?: string;
}) {
  const total = serviceBonus + reward;
  return (
    <div className={className}>
      <p className={cn("text-xs", size === "lg" ? "text-on-night-2" : "text-muted-fg")}>{total > 0 ? "Bonus až" : "Bonus"}</p>
      <p className={cn("font-bold tracking-tight", size === "lg" ? "text-5xl" : "text-2xl text-money")}>{total > 0 ? czk(total) : "—"}</p>
      <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px] font-semibold">
        {serviceBonus > 0 && (
          <span className={cn("rounded-full px-2 py-0.5", size === "lg" ? "bg-white/12 text-on-night" : "bg-muted text-fg")}>
            od {partner} {czk(serviceBonus)}
          </span>
        )}
        {reward > 0 && <span className="rounded-full bg-action px-2 py-0.5 text-action-fg">od nás +{czk(reward)}</span>}
      </div>
    </div>
  );
}
