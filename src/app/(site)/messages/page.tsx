import { MessagesSquare } from "lucide-react";
import type { Metadata } from "next";
import { ConversationList } from "@/components/messages/conversation-list";
import { requireUser } from "@/lib/auth";
import { getConversations } from "@/lib/conversations";

export const metadata: Metadata = { title: "Zprávy" };

export default async function MessagesPage() {
  const user = await requireUser("/messages");
  const conversations = await getConversations(user.id);
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="grid h-[calc(100dvh-10rem)] min-h-[480px] overflow-hidden rounded-3xl border border-border bg-card shadow-[var(--shadow-soft)] md:grid-cols-[320px_1fr]">
        <div className="flex flex-col overflow-hidden border-border md:border-r">
          <div className="border-b border-border px-5 py-4">
            <h1 className="text-lg font-semibold tracking-tight">Zprávy</h1>
          </div>
          <div className="flex-1 overflow-y-auto">
            <ConversationList conversations={conversations} />
          </div>
        </div>
        <div className="hidden flex-col items-center justify-center text-center md:flex">
          <div className="grid size-14 place-items-center rounded-2xl bg-muted text-muted-fg">
            <MessagesSquare className="size-7" />
          </div>
          <p className="mt-4 font-semibold">Vyber konverzaci</p>
          <p className="mt-1 text-sm text-muted-fg">Tady uvidíš zprávy se svými tvůrci a členy.</p>
        </div>
      </div>
    </div>
  );
}
