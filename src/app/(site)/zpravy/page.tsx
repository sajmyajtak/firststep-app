import { and, desc, eq, inArray } from "drizzle-orm";
import { ArrowRight, MessageSquare } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { LogoMark } from "@/components/layout/logo";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { bankTransactions, notifications, type NotificationType } from "@/lib/db/schema";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Zprávy" };

const TAG: Record<NotificationType, string> = {
  claim_approved: "Odměna",
  claim_rejected: "Výzva",
  payout_paid: "Výplata",
  payout_rejected: "Výplata",
  referral_bonus: "Bonus",
  insight: "Tip z plateb",
  new_offer: "Nová výzva",
  code_used: "Tvůj kód",
  welcome: "Vítej",
};

export default async function MessagesPage() {
  const user = await requireUser("/zpravy");
  const [rows, hasStatement] = await Promise.all([
    db.query.notifications.findMany({
      where: eq(notifications.userId, user.id),
      orderBy: desc(notifications.createdAt),
      limit: 100,
    }),
    db.$count(bankTransactions, eq(bankTransactions.userId, user.id)),
  ]);
  const unreadIds = rows.filter((r) => !r.isRead).map((r) => r.id);
  if (unreadIds.length) {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(and(eq(notifications.userId, user.id), inArray(notifications.id, unreadIds)));
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-6 flex items-center gap-3">
        <LogoMark className="size-11" />
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Zprávy</h1>
          <p className="text-sm text-muted-fg">
            {unreadIds.length ? `${unreadIds.length} nových` : "Hlídám tvoje odměny a platby a ozvu se, když najdu něco užitečného."}
          </p>
        </div>
      </div>

      {!hasStatement && (
        <Link
          href="/propojit"
          className="mb-6 flex items-center gap-4 rounded-3xl bg-night p-5 text-on-night shadow-[var(--shadow-lift)] transition-transform hover:-translate-y-0.5"
        >
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-action text-action-fg">
            <MessageSquare className="size-5" />
          </span>
          <span className="flex-1">
            <span className="block font-semibold">Chceš, abych ti hlídal výdaje?</span>
            <span className="block text-sm text-on-night-2">Nahraj výpis z banky a pošlu ti tipy, kde ušetřit.</span>
          </span>
          <ArrowRight className="size-5" />
        </Link>
      )}

      {rows.length === 0 ? (
        <EmptyState icon={MessageSquare} title="Zatím žádné zprávy" description="Ozvu se, až dostaneš odměnu nebo najdu tip." />
      ) : (
        <ol className="flex flex-col gap-4">
          {rows.map((n) => (
            <li key={n.id} className="flex gap-3">
              <LogoMark className="mt-1 size-8 shrink-0" />
              <div className="min-w-0 flex-1">
                <div
                  className={cn(
                    "rounded-3xl rounded-tl-lg border bg-card px-5 py-4 shadow-[var(--shadow-soft)]",
                    n.isRead ? "border-border" : "border-transparent ring-2 ring-action",
                  )}
                >
                  <div className="mb-1.5 flex items-center gap-2 text-[11px] font-semibold tracking-wide text-muted-fg uppercase">
                    <span>{TAG[n.type]}</span>
                    <span>·</span>
                    <span className="font-medium normal-case">{timeAgo(n.createdAt)}</span>
                  </div>
                  <p className="font-semibold leading-snug">{n.title}</p>
                  {n.body && <p className="mt-1 text-sm leading-relaxed text-muted-fg">{n.body}</p>}
                  {n.href && (
                    <ButtonLink href={n.href} size="sm" variant={n.type === "insight" ? "primary" : "secondary"} className="mt-3">
                      {n.type === "insight" ? "Ukaž mi to" : "Otevřít"} <ArrowRight />
                    </ButtonLink>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
