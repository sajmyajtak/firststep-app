import { MessagesSquare } from "lucide-react";
import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import type { Conversation } from "@/lib/conversations";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

export function ConversationList({ conversations, activeId }: { conversations: Conversation[]; activeId?: string }) {
  if (conversations.length === 0) {
    return (
      <div className="flex flex-col items-center px-6 py-16 text-center">
        <div className="grid size-12 place-items-center rounded-2xl bg-brand-soft text-brand">
          <MessagesSquare className="size-6" />
        </div>
        <p className="mt-4 font-semibold">Žádné konverzace</p>
        <p className="mt-1 text-sm text-muted-fg">
          Napsat můžeš tvůrcům, které podporuješ — tlačítkem „Napsat zprávu“ na jejich stránce.
        </p>
      </div>
    );
  }
  return (
    <ul className="flex flex-col p-2">
      {conversations.map((c) => (
        <li key={c.user.id}>
          <Link
            href={`/messages/${c.user.id}`}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-muted",
              activeId === c.user.id && "bg-muted",
            )}
          >
            <Avatar src={c.user.avatarUrl} name={c.user.name} size="md" />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <p className={cn("truncate text-sm", c.unread ? "font-semibold" : "font-medium")}>{c.user.name}</p>
                <span className="shrink-0 text-[11px] text-muted-fg">{timeAgo(c.lastAt)}</span>
              </div>
              <p className={cn("truncate text-xs", c.unread ? "text-fg" : "text-muted-fg")}>
                {c.lastFromMe && "Ty: "}
                {c.lastMessage}
              </p>
            </div>
            {c.unread > 0 && (
              <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1.5 text-[10px] font-semibold text-brand-fg">
                {c.unread}
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
