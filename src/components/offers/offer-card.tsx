import { ArrowUpRight, Clock, Flame, Ticket } from "lucide-react";
import Link from "next/link";
import { category, DIFFICULTY_LABEL } from "@/lib/constants";
import { daysLeft, formatDuration } from "@/lib/format";
import { BonusBreakdown } from "@/components/referrals/bonus-breakdown";
import type { OfferCard as OfferCardData } from "@/lib/offers";
import { cn } from "@/lib/utils";
import { ClaimStatusBadge } from "./claim-status";
import { PartnerLogo } from "./partner-logo";

export function OfferCard({ offer, className }: { offer: OfferCardData; className?: string }) {
  const left = offer.endsAt ? daysLeft(offer.endsAt) : null;
  const done = offer.claimStatus === "approved";
  return (
    <Link
      href={`/nabidky/${offer.slug}`}
      className={cn(
        "group relative flex flex-col rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-soft)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]",
        done && "opacity-75",
        className,
      )}
    >
      <div className="flex items-start gap-3.5">
        <PartnerLogo partner={offer.partner} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium text-muted-fg">
            {offer.partner.name} · {category(offer.category).short}
          </p>
          <h3 className="mt-0.5 line-clamp-2 leading-snug font-semibold tracking-tight">{offer.title}</h3>
        </div>
        <ArrowUpRight className="size-5 shrink-0 text-muted-fg opacity-0 transition-opacity group-hover:opacity-100" />
      </div>

      <p className="mt-3 line-clamp-2 text-sm text-muted-fg">{offer.summary}</p>

      <div className="mt-4 flex flex-wrap items-center gap-1.5 text-xs">
        <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 font-medium">
          <Clock className="size-3.5" /> {formatDuration(offer.timeMinutes)}
        </span>
        <span className="rounded-full bg-muted px-2.5 py-1 font-medium">{DIFFICULTY_LABEL[offer.difficulty]}</span>
        {left != null && left <= 14 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[color-mix(in_oklch,var(--danger)_12%,transparent)] px-2.5 py-1 font-medium text-danger">
            <Flame className="size-3.5" /> {left <= 1 ? "Končí dnes" : `Končí za ${left} dní`}
          </span>
        )}
      </div>

      <div className="mt-auto flex items-end justify-between gap-3 pt-5">
        <BonusBreakdown serviceBonus={offer.serviceBonus} reward={offer.reward} partner={offer.partner.name} />
        <div className="flex flex-col items-end gap-1.5">
          {offer.claimStatus ? (
            <ClaimStatusBadge status={offer.claimStatus} />
          ) : offer.isFeatured ? (
            <span className="rounded-full bg-fg px-2.5 py-1 text-[11px] font-semibold text-bg">Doporučujeme</span>
          ) : null}
          {(offer.hasReferralCode || offer.allowCommunityCodes) && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-fg">
              <Ticket className="size-3" /> přes kód
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
