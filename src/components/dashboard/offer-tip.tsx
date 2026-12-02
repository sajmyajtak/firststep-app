import { ChevronRight, Clock, X } from "lucide-react";
import Link from "next/link";
import { dismissOfferAction } from "@/actions/offers";
import { ActionButton } from "@/components/common/action-button";
import { PartnerLogo } from "@/components/offers/partner-logo";
import { formatDuration, formatMoney } from "@/lib/format";
import type { OfferCard } from "@/lib/offers";

/** An offer as a compact tip row with a reward chip and "not interested". */
export function OfferTip({ offer }: { offer: OfferCard }) {
  return (
    <div className="group relative">
      <Link
        href={`/nabidky/${offer.slug}`}
        className="flex items-start gap-4 rounded-3xl border border-border bg-card p-4 pr-12 shadow-[var(--shadow-soft)] transition-shadow hover:shadow-[var(--shadow-lift)] sm:p-5 sm:pr-14"
      >
        <PartnerLogo partner={offer.partner} size="sm" className="mt-0.5" />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold leading-snug">{offer.title}</span>
          <span className="mt-0.5 line-clamp-2 block text-sm text-muted-fg">{offer.summary}</span>
          <span className="mt-2 flex flex-wrap items-center gap-2">
            <span className="inline-flex rounded-full bg-action px-2.5 py-0.5 text-xs font-bold text-action-fg">
              bonus až {formatMoney(offer.reward + offer.serviceBonus)}
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-muted-fg">
              <Clock className="size-3" /> {formatDuration(offer.timeMinutes)}
            </span>
          </span>
        </span>
        <ChevronRight className="mt-2 size-5 shrink-0 text-muted-fg" />
      </Link>
      <ActionButton
        variant="ghost"
        size="icon-sm"
        aria-label="Nezajímá mě"
        title="Nezajímá mě"
        className="absolute top-3 right-3 opacity-60 hover:opacity-100"
        action={dismissOfferAction.bind(null, offer.id)}
        successMessage="Dobře, tuhle už ti nebudu nabízet"
      >
        <X />
      </ActionButton>
    </div>
  );
}
