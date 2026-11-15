import { and, desc, eq, inArray } from "drizzle-orm";
import { Bell, Heart, MessageCircle, MessageSquare, PenSquare, UserMinus, UserPlus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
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
  new_member: { icon: UserPlus, cls: "bg-[color-mix(in_oklch,var(--success)_16%,transparent)] text-success" },
  new_post: { icon: PenSquare, cls: "bg-brand-soft text-brand" },
  new_comment: { icon: MessageSquare, cls: "bg-[color-mix(in_oklch,oklch(0.65_0.15_230)_16%,transparent)] text-[oklch(0.6_0.15_230)]" },
  new_like: { icon: Heart, cls: "bg-[color-mix(in_oklch,oklch(0.62_0.22_15)_14%,transparent)] text-[oklch(0.62_0.22_15)]" },
  membership_canceled: { icon: UserMinus, cls: "bg-[color-mix(in_oklch,var(--warning)_18%,transparent)] text-[color-mix(in_oklch,var(--warning)_70%,var(--fg))]" },
  new_message: { icon: MessageCircle, cls: "bg-brand-soft text-brand" },
};

export default async function NotificationsPage() {
  const user = await requireUser("/notifications");
  const rows = await db.query.notifications.findMany({
    where: eq(notifications.userId, user.id),
    with: { actor: { columns: { name: true, avatarUrl: true } } },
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
      <PageHeader
        title="Oznámení"
        description={unreadIds.length ? `${unreadIds.length} nových` : "Všechno máš přečtené ✨"}
      />
      {rows.length === 0 ? (
        <EmptyState icon={Bell} title="Žádná oznámení" description="Až se něco stane, dáme ti vědět tady." />
      ) : (
        <Card className="divide-y divide-border overflow-hidden">
          {rows.map((n) => {
            const meta = ICONS[n.type];
            const content = (
              <div className={cn("flex gap-4 px-5 py-4 transition-colors hover:bg-muted/60", !n.isRead && "bg-brand-soft/40")}>
                <div className="relative shrink-0">
                  {n.actor ? (
                    <Avatar src={n.actor.avatarUrl} name={n.actor.name} size="md" />
                  ) : (
                    <span className={cn("grid size-10 place-items-center rounded-full", meta.cls)}>
                      <meta.icon className="size-5" />
                    </span>
                  )}
                  {n.actor && (
                    <span className={cn("absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full ring-2 ring-card", meta.cls)}>
                      <meta.icon className="size-3" />
                    </span>
                  )}
                </div>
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
                {content}
              </Link>
            ) : (
              <div key={n.id}>{content}</div>
            );
          })}
        </Card>
      )}
    </div>
  );
}
