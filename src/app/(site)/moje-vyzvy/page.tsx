import { ListChecks } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CLAIM_STATUS, ClaimStatusBadge } from "@/components/offers/claim-status";
import { PartnerLogo } from "@/components/offers/partner-logo";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { requireUser } from "@/lib/auth";
import type { ClaimStatus } from "@/lib/db/schema";
import { formatDate, formatMoney } from "@/lib/format";
import { getUserClaims } from "@/lib/offers";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Moje výzvy" };

const TABS: { id: ClaimStatus; label: string }[] = [
  { id: "started", label: "Rozpracované" },
  { id: "submitted", label: "Ověřujeme" },
  { id: "approved", label: "Vyplacené" },
  { id: "rejected", label: "Zamítnuté" },
];

export default async function MyClaimsPage({ searchParams }: PageProps<"/moje-vyzvy">) {
  const user = await requireUser("/moje-vyzvy");
  const sp = await searchParams;
  const all = await getUserClaims(user.id);
  const counts = Object.fromEntries(TABS.map((t) => [t.id, all.filter((c) => c.status === t.id).length])) as Record<
    ClaimStatus,
    number
  >;
  const requested = TABS.find((t) => t.id === sp.stav)?.id;
  const tab = requested ?? TABS.find((t) => counts[t.id] > 0)?.id ?? "started";
  const list = all.filter((c) => c.status === tab);
  const sum = (s: ClaimStatus) => all.filter((c) => c.status === s).reduce((a, c) => a + c.reward + c.offer.serviceBonus, 0);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader
        title="Moje výzvy"
        description="Registrace přes doporučení, které máš rozjeté, a bonusy za ně."
        actions={<ButtonLink href="/nabidky">Najít další bonusy</ButtonLink>}
      />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {TABS.map((t) => {
          const meta = CLAIM_STATUS[t.id];
          return (
            <Link
              key={t.id}
              href={`/moje-vyzvy?stav=${t.id}`}
              className={cn(
                "rounded-2xl border p-4 transition-colors",
                tab === t.id ? "border-fg bg-card shadow-[var(--shadow-soft)]" : "border-border hover:bg-muted/60",
              )}
            >
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-fg">
                <meta.icon className="size-3.5" /> {t.label}
              </p>
              <p className="mt-1 text-2xl font-semibold tracking-tight">{counts[t.id]}</p>
              <p className="text-xs text-muted-fg">{formatMoney(sum(t.id))}</p>
            </Link>
          );
        })}
      </div>

      {list.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title={
            tab === "started"
              ? "Nic rozpracovaného"
              : tab === "submitted"
                ? "Nic nečeká na ověření"
                : tab === "approved"
                  ? "Zatím žádná potvrzená registrace"
                  : "Žádná zamítnutá výzva"
          }
          description="Vyber si program, zaregistruj se přes doporučení a bonus se ti tu objeví."
          action={<ButtonLink href="/nabidky">Procházet bonusy</ButtonLink>}
        />
      ) : (
        <Card className="divide-y divide-border overflow-hidden">
          {list.map((c) => (
            <Link
              key={c.id}
              href={`/nabidky/${c.offer.slug}`}
              className="flex items-center gap-4 p-4 transition-colors hover:bg-muted/50 sm:px-5"
            >
              <PartnerLogo partner={c.offer.partner} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{c.offer.title}</p>
                <p className="mt-0.5 truncate text-xs text-muted-fg">
                  {c.status === "started" && `Zahájeno ${formatDate(c.startedAt)} · potvrď splnění`}
                  {c.status === "submitted" &&
                    `Odesláno ${formatDate(c.submittedAt ?? c.startedAt)} · ověření obvykle do ${c.offer.confirmDays} dnů`}
                  {c.status === "approved" && `Potvrzeno ${formatDate(c.decidedAt ?? c.startedAt)}`}
                  {c.status === "rejected" && (c.adminNote ?? "Zamítnuto")}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1.5">
                <span className={cn("text-sm font-semibold", c.status === "rejected" ? "text-muted-fg line-through" : "text-money")}>
                  +{formatMoney(c.reward + c.offer.serviceBonus)}
                </span>
                <ClaimStatusBadge status={c.status} />
              </div>
            </Link>
          ))}
        </Card>
      )}
    </div>
  );
}
