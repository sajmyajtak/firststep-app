import { and, desc, eq, sql } from "drizzle-orm";
import { Check, ClipboardCheck, ExternalLink, ImageIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { approveClaimAction } from "@/actions/admin";
import { RejectForm } from "@/components/admin/reject-form";
import { ActionButton } from "@/components/common/action-button";
import { ClaimStatusBadge } from "@/components/offers/claim-status";
import { PartnerLogo } from "@/components/offers/partner-logo";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { db } from "@/lib/db";
import { claims, type ClaimStatus } from "@/lib/db/schema";
import { formatDateTime, formatMoney, timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Ke schválení · Administrace" };

const TABS: { id: ClaimStatus; label: string }[] = [
  { id: "submitted", label: "Ke schválení" },
  { id: "started", label: "Rozpracované" },
  { id: "approved", label: "Schválené" },
  { id: "rejected", label: "Zamítnuté" },
];

export default async function AdminClaimsPage({ searchParams }: PageProps<"/admin/vyzvy">) {
  const sp = await searchParams;
  const tab = (TABS.find((t) => t.id === sp.stav)?.id ?? "submitted") as ClaimStatus;
  const counts = await db
    .select({ status: claims.status, n: sql<number>`count(*)`.mapWith(Number) })
    .from(claims)
    .groupBy(claims.status);
  const countOf = (s: ClaimStatus) => counts.find((c) => c.status === s)?.n ?? 0;

  const rows = await db.query.claims.findMany({
    where: and(eq(claims.status, tab)),
    orderBy: tab === "submitted" ? sql`${claims.submittedAt} asc` : desc(claims.startedAt),
    limit: 100,
    with: {
      user: { columns: { id: true, name: true, email: true, createdAt: true } },
      offer: { with: { partner: true } },
    },
  });

  return (
    <>
      <PageHeader title="Výzvy" description="Zkontroluj důkazy a potvrď odměny. Nejstarší jsou nahoře." />
      <div className="scrollbar-none mb-5 flex gap-1 overflow-x-auto rounded-full bg-muted p-1 text-sm sm:w-fit">
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={`/admin/vyzvy?stav=${t.id}`}
            className={cn(
              "shrink-0 rounded-full px-3.5 py-1.5 font-medium text-muted-fg transition-colors",
              tab === t.id && "bg-card text-fg shadow-sm",
            )}
          >
            {t.label} <span className="text-xs opacity-70">{countOf(t.id)}</span>
          </Link>
        ))}
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={ClipboardCheck} title="Nic tu není" description={tab === "submitted" ? "Všechno máš vyřízené 🎉" : undefined} />
      ) : (
        <div className="flex flex-col gap-4">
          {rows.map((c) => (
            <Card key={c.id} className="p-5">
              <div className="flex flex-col gap-4 md:flex-row md:items-start">
                <div className="flex min-w-0 flex-1 gap-4">
                  <PartnerLogo partner={c.offer.partner} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/nabidky/${c.offer.slug}`} className="font-semibold hover:underline">
                        {c.offer.title}
                      </Link>
                      <ClaimStatusBadge status={c.status} />
                    </div>
                    <p className="mt-1 text-sm text-muted-fg">
                      <span className="font-medium text-fg">{c.user.name}</span> · {c.user.email} · účet od {timeAgo(c.user.createdAt)}
                    </p>
                    <p className="mt-1 text-xs text-muted-fg">
                      Zahájeno {formatDateTime(c.startedAt)}
                      {c.submittedAt && ` · odesláno ${formatDateTime(c.submittedAt)}`}
                      {c.decidedAt && ` · rozhodnuto ${formatDateTime(c.decidedAt)}`}
                      {" · "}click_id <code className="font-mono">{c.clickId}</code>
                    </p>
                    {c.note && <p className="mt-3 rounded-xl bg-muted px-3 py-2 text-sm">„{c.note}“</p>}
                    {c.adminNote && <p className="mt-2 text-xs text-muted-fg">Poznámka: {c.adminNote}</p>}
                  </div>
                </div>
                <div className="flex shrink-0 items-start gap-4">
                  {c.proofUrl ? (
                    <a href={c.proofUrl} target="_blank" rel="noopener" className="group relative block size-24 overflow-hidden rounded-xl border border-border bg-muted">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={c.proofUrl} alt="Důkaz" className="size-full object-cover" />
                      <span className="absolute inset-0 grid place-items-center bg-black/40 text-white opacity-0 transition-opacity group-hover:opacity-100">
                        <ExternalLink className="size-4" />
                      </span>
                    </a>
                  ) : (
                    <span className="grid size-24 place-items-center rounded-xl border border-dashed border-border text-center text-[11px] text-muted-fg">
                      <span>
                        <ImageIcon className="mx-auto mb-1 size-4" />
                        bez důkazu
                      </span>
                    </span>
                  )}
                  <p className="text-xl font-semibold text-money">+{formatMoney(c.reward)}</p>
                </div>
              </div>
              {(c.status === "submitted" || c.status === "started") && (
                <div className="mt-4 flex flex-wrap items-start gap-2 border-t border-border pt-4">
                  <ActionButton
                    size="sm"
                    action={approveClaimAction.bind(null, c.id)}
                    successMessage={`Schváleno, ${formatMoney(c.reward)} připsáno`}
                  >
                    <Check /> Schválit a připsat {formatMoney(c.reward)}
                  </ActionButton>
                  <RejectForm kind="claim" id={c.id} />
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
