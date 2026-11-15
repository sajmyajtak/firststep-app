import { desc, eq, sql } from "drizzle-orm";
import { Check, Landmark } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { markPayoutPaidAction } from "@/actions/admin";
import { RejectForm } from "@/components/admin/reject-form";
import { ActionButton } from "@/components/common/action-button";
import { CopyField } from "@/components/common/copy-field";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { db } from "@/lib/db";
import { payouts, type PayoutStatus } from "@/lib/db/schema";
import { formatDateTime, formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Výplaty · Administrace" };

const TABS: { id: PayoutStatus; label: string }[] = [
  { id: "requested", label: "Ke zpracování" },
  { id: "paid", label: "Odeslané" },
  { id: "rejected", label: "Zamítnuté" },
];

export default async function AdminPayoutsPage({ searchParams }: PageProps<"/admin/vyplaty">) {
  const sp = await searchParams;
  const tab = (TABS.find((t) => t.id === sp.stav)?.id ?? "requested") as PayoutStatus;
  const [rows, [sum]] = await Promise.all([
    db.query.payouts.findMany({
      where: eq(payouts.status, tab),
      orderBy: tab === "requested" ? sql`${payouts.createdAt} asc` : desc(payouts.processedAt),
      limit: 200,
      with: { user: { columns: { name: true, email: true } } },
    }),
    db
      .select({ sum: sql<number>`coalesce(sum(${payouts.amount}),0)`.mapWith(Number) })
      .from(payouts)
      .where(eq(payouts.status, tab)),
  ]);

  return (
    <>
      <PageHeader
        title="Výplaty"
        description="Pošli peníze bankovním převodem a pak výběr označ jako odeslaný."
      />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 rounded-full bg-muted p-1 text-sm">
          {TABS.map((t) => (
            <Link
              key={t.id}
              href={`/admin/vyplaty?stav=${t.id}`}
              className={cn("rounded-full px-3.5 py-1.5 font-medium text-muted-fg", tab === t.id && "bg-card text-fg shadow-sm")}
            >
              {t.label}
            </Link>
          ))}
        </div>
        <p className="text-sm text-muted-fg">
          Celkem: <strong className="text-fg">{formatMoney(sum?.sum ?? 0)}</strong>
        </p>
      </div>
      {rows.length === 0 ? (
        <EmptyState icon={Landmark} title="Žádné výběry" description={tab === "requested" ? "Nic nečeká na odeslání." : undefined} />
      ) : (
        <div className="flex flex-col gap-3">
          {rows.map((p) => (
            <Card key={p.id} className="p-5">
              <div className="flex flex-col gap-4 md:flex-row md:items-center">
                <div className="min-w-0 flex-1">
                  <p className="text-2xl font-semibold tracking-tight">{formatMoney(p.amount)}</p>
                  <p className="mt-1 text-sm">
                    {p.user.name} <span className="text-muted-fg">· {p.user.email}</span>
                  </p>
                  <p className="text-xs text-muted-fg">
                    Požádáno {formatDateTime(p.createdAt)}
                    {p.processedAt && ` · zpracováno ${formatDateTime(p.processedAt)}`}
                  </p>
                  {p.adminNote && <p className="mt-1 text-xs text-danger">{p.adminNote}</p>}
                </div>
                <div className="flex flex-col gap-1.5 md:w-80">
                  <p className="text-xs text-muted-fg">Účet · {p.accountName}</p>
                  <CopyField value={p.account} />
                </div>
                {tab !== "requested" && (
                  <Badge variant={p.status === "paid" ? "success" : "danger"}>{p.status === "paid" ? "Odesláno" : "Zamítnuto"}</Badge>
                )}
              </div>
              {tab === "requested" && (
                <div className="mt-4 flex flex-wrap items-start gap-2 border-t border-border pt-4">
                  <ActionButton size="sm" action={markPayoutPaidAction.bind(null, p.id)} confirm="Opravdu odesláno?" successMessage="Označeno jako odeslané">
                    <Check /> Peníze odeslány
                  </ActionButton>
                  <RejectForm kind="payout" id={p.id} />
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
