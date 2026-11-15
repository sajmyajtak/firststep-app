import { and, desc, eq, inArray } from "drizzle-orm";
import { Bell, CheckCircle2, Gift, Hand, Landmark, Users, XCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { notifications, type NotificationType } from "@/lib/db/schema";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Oznámení" };

const ICONS: Record<NotificationType, { icon: typeof Bell; cls: string }> = {
  claim_approved: { icon: CheckCircle2, cls: "bg-brand-soft text-brand" },
  claim_rejected: { icon: XCircle, cls: "bg-[color-mix(in_oklch,var(--danger)_14%,transparent)] text-danger" },
  payout_paid: { icon: Landmark, cls: "bg-brand-soft text-brand" },
  payout_rejected: { icon: XCircle, cls: "bg-[color-mix(in_oklch,var(--danger)_14%,transparent)] text-danger" },
  referral_bonus: { icon: Users, cls: "bg-brand-soft text-brand" },
  welcome: { icon: Hand, cls: "bg-[color-mix(in_oklch,var(--warning)_20%,transparent)] text-[color-mix(in_oklch,var(--warning)_70%,var(--fg))]" },
};

export default async function NotificationsPage() {
  const user = await requireUser("/oznameni");
  const rows = await db.query.notifications.findMany({
    where: eq(notifications.userId, user.id),
    orderBy: desc(notifications.createdAt),
    limit: 100,
  });
  const unreadIds = rows.filter((r) => !r.isRead).map((r) => r.id);
  if (unreadIds.length) {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(and(eq(notifications.userId, user.id), inArray(notifications.id, unreadIds)));
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader title="Oznámení" description={unreadIds.length ? `${unreadIds.length} nových` : "Všechno máš přečtené ✨"} />
      {rows.length === 0 ? (
        <EmptyState icon={Gift} title="Žádná oznámení" description="Dáme ti vědět, až dostaneš odměnu." />
      ) : (
        <Card className="divide-y divide-border overflow-hidden">
          {rows.map((n) => {
            const meta = ICONS[n.type];
            const body = (
              <div className={cn("flex gap-4 px-5 py-4 transition-colors hover:bg-muted/60", !n.isRead && "bg-brand-soft/40")}>
                <span className={cn("grid size-10 shrink-0 place-items-center rounded-full", meta.cls)}>
                  <meta.icon className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{n.title}</p>
                  {n.body && <p className="mt-0.5 line-clamp-2 text-sm text-muted-fg">{n.body}</p>}
                  <p className="mt-1 text-xs text-muted-fg">{timeAgo(n.createdAt)}</p>
                </div>
                {!n.isRead && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-brand" aria-label="Nové" />}
              </div>
            );
            return n.href ? (
              <Link key={n.id} href={n.href} className="block">
                {body}
              </Link>
            ) : (
              <div key={n.id}>{body}</div>
            );
          })}
        </Card>
      )}
    </div>
  );
}
