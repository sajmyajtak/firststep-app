import { Check, Crown } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { formatPrice, plural } from "@/lib/format";
import type { TierWithCount } from "@/lib/queries";
import { cn } from "@/lib/utils";

export function TierCard({
  tier,
  accent,
  highlighted,
  state,
}: {
  tier: TierWithCount;
  accent: string;
  highlighted?: boolean;
  state: "owner" | "current" | "switch" | "join" | "full" | "guest";
}) {
  const spotsLeft = tier.maxMembers ? Math.max(0, tier.maxMembers - tier.memberCount) : null;
  return (
    <div
      className={cn(
        "relative flex flex-col rounded-2xl border bg-card p-6 shadow-[var(--shadow-soft)] transition-shadow hover:shadow-[var(--shadow-lift)]",
        highlighted ? "border-transparent" : "border-border",
      )}
      style={highlighted ? { boxShadow: `0 0 0 2px ${accent}, var(--shadow-lift)` } : undefined}
    >
      {highlighted && (
        <span
          className="absolute -top-3 left-6 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold text-white"
          style={{ background: accent }}
        >
          <Crown className="size-3" /> Nejoblíbenější
        </span>
      )}
      {tier.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={tier.imageUrl} alt="" className="mb-4 aspect-[16/9] w-full rounded-xl object-cover" />
      )}
      <h3 className="text-lg font-semibold tracking-tight">{tier.name}</h3>
      <p className="mt-2 flex items-baseline gap-1">
        <span className="text-3xl font-semibold tracking-tight">{formatPrice(tier.price)}</span>
        <span className="text-sm text-muted-fg">/ měsíc</span>
      </p>
      {tier.description && <p className="mt-3 text-sm text-muted-fg">{tier.description}</p>}

      <div className="mt-5">
        {state === "owner" ? (
          <ButtonLink href={`/studio/tiers/${tier.id}`} variant="outline" className="w-full">
            Upravit úroveň
          </ButtonLink>
        ) : state === "current" ? (
          <ButtonLink href="/memberships" variant="secondary" className="w-full">
            <Check /> Tvoje úroveň
          </ButtonLink>
        ) : state === "full" ? (
          <span className="flex h-10 w-full items-center justify-center rounded-full bg-muted text-sm font-medium text-muted-fg">
            Vyprodáno
          </span>
        ) : (
          <ButtonLink
            href={`/checkout/${tier.id}`}
            className="w-full text-white"
            style={{ background: accent }}
          >
            {state === "switch" ? "Přejít na tuto úroveň" : "Připojit se"}
          </ButtonLink>
        )}
      </div>

      {tier.benefits.length > 0 && (
        <ul className="mt-5 space-y-2.5 border-t border-border pt-5 text-sm">
          {tier.benefits.map((b, i) => (
            <li key={i} className="flex gap-2.5">
              <Check className="mt-0.5 size-4 shrink-0" style={{ color: accent }} />
              <span>{b}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-auto pt-5 text-xs text-muted-fg">
        {tier.memberCount} {plural(tier.memberCount, ["člen", "členové", "členů"])}
        {spotsLeft != null && ` · zbývá ${spotsLeft} ${plural(spotsLeft, ["místo", "místa", "míst"])}`}
      </p>
    </div>
  );
}
