import { eq } from "drizzle-orm";
import { ArrowLeft, Lock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ConversationList } from "@/components/messages/conversation-list";
import { MessageComposer } from "@/components/messages/message-composer";
import { ThreadScroller } from "@/components/messages/thread-scroller";
import { Avatar } from "@/components/ui/avatar";
import { requireUser } from "@/lib/auth";
import { getConversations, getThread } from "@/lib/conversations";
import { db } from "@/lib/db";
import { creators, users } from "@/lib/db/schema";
import { formatShortDate } from "@/lib/format";
import { canMessage } from "@/lib/messaging";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Zprávy" };

const timeFmt = new Intl.DateTimeFormat("cs-CZ", { hour: "2-digit", minute: "2-digit" });

export default async function ThreadPage({ params }: PageProps<"/messages/[userId]">) {
  const { userId: otherId } = await params;
  const user = await requireUser(`/messages/${otherId}`);
  const other = await db.query.users.findFirst({
    where: eq(users.id, otherId),
    columns: { id: true, name: true, avatarUrl: true },
  });
  if (!other || other.id === user.id) notFound();

  const [thread, conversations, allowed, otherCreator] = await Promise.all([
    getThread(user.id, other.id),
    getConversations(user.id),
    canMessage(user.id, other.id),
    db.query.creators.findFirst({ where: eq(creators.userId, other.id), columns: { slug: true, name: true } }),
  ]);
  // conversations were loaded concurrently with marking as read — clear the active badge
  const list = conversations.map((c) => (c.user.id === other.id ? { ...c, unread: 0 } : c));

  let lastDay = "";

  return (
    <div className="mx-auto max-w-6xl px-0 sm:px-6 sm:py-8">
      <div className="grid h-[calc(100dvh-8rem)] min-h-[480px] overflow-hidden border-border bg-card sm:h-[calc(100dvh-10rem)] sm:rounded-3xl sm:border sm:shadow-[var(--shadow-soft)] md:grid-cols-[320px_1fr]">
        <div className="hidden flex-col overflow-hidden border-r border-border md:flex">
          <div className="border-b border-border px-5 py-4">
            <h1 className="text-lg font-semibold tracking-tight">Zprávy</h1>
          </div>
          <div className="flex-1 overflow-y-auto">
            <ConversationList conversations={list} activeId={other.id} />
          </div>
        </div>
        <div className="flex min-h-0 flex-col">
          <div className="flex items-center gap-3 border-b border-border px-4 py-3">
            <Link href="/messages" className="grid size-9 place-items-center rounded-full hover:bg-muted md:hidden" aria-label="Zpět">
              <ArrowLeft className="size-5" />
            </Link>
            <Avatar src={other.avatarUrl} name={other.name} size="md" />
            <div className="min-w-0">
              <p className="truncate font-semibold">{other.name}</p>
              {otherCreator && (
                <Link href={`/${otherCreator.slug}`} className="text-xs text-brand hover:underline">
                  Zobrazit stránku tvůrce
                </Link>
              )}
            </div>
          </div>
          <ThreadScroller count={thread.length}>
            {thread.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <Avatar src={other.avatarUrl} name={other.name} size="xl" />
                <p className="mt-4 font-semibold">{other.name}</p>
                <p className="mt-1 text-sm text-muted-fg">Začni konverzaci — napiš první zprávu.</p>
              </div>
            ) : (
              <div className="flex flex-col gap-1.5">
                {thread.map((m, i) => {
                  const mine = m.senderId === user.id;
                  const day = formatShortDate(m.createdAt);
                  const showDay = day !== lastDay;
                  lastDay = day;
                  const next = thread[i + 1];
                  const tail = !next || next.senderId !== m.senderId;
                  return (
                    <div key={m.id}>
                      {showDay && (
                        <p className="my-4 text-center text-[11px] font-medium tracking-wide text-muted-fg uppercase">{day}</p>
                      )}
                      <div className={cn("flex", mine ? "justify-end" : "justify-start")}>
                        <div
                          className={cn(
                            "max-w-[78%] rounded-3xl px-4 py-2.5 text-sm leading-relaxed break-words whitespace-pre-line",
                            mine ? "bg-brand text-brand-fg" : "bg-muted text-fg",
                            tail && (mine ? "rounded-br-lg" : "rounded-bl-lg"),
                          )}
                          title={timeFmt.format(m.createdAt)}
                        >
                          {m.body}
                        </div>
                      </div>
                      {tail && (
                        <p className={cn("mt-1 px-2 text-[10px] text-muted-fg", mine ? "text-right" : "text-left")}>
                          {timeFmt.format(m.createdAt)}
                          {mine && m.readAt && " · Přečteno"}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </ThreadScroller>
          {allowed ? (
            <MessageComposer recipientId={other.id} />
          ) : (
            <div className="flex items-center gap-2 border-t border-border px-5 py-4 text-sm text-muted-fg">
              <Lock className="size-4 shrink-0" />
              Psát si můžeš jen s tvůrci, které podporuješ, nebo se svými členy.
              {otherCreator && (
                <Link href={`/${otherCreator.slug}#clenstvi`} className="font-medium text-brand hover:underline">
                  Připojit se
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
