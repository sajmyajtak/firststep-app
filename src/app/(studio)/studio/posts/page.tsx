import { CalendarClock, Eye, FileText, Heart, MessageSquare, Pencil, Pin, PinOff, Plus, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { deletePostAction, togglePinAction } from "@/actions/studio";
import { ActionButton } from "@/components/common/action-button";
import { FlashToast } from "@/components/common/flash-toast";
import { AccessBadge } from "@/components/content/access-badge";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { requireCreator } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { getPosts } from "@/lib/queries";

export const metadata: Metadata = { title: "Příspěvky · Studio" };

export default async function StudioPostsPage() {
  const { user, creator } = await requireCreator();
  const posts = await getPosts({
    creatorId: creator.id,
    viewerId: user.id,
    includeScheduled: true,
    limit: 200,
  });
  const now = new Date();

  return (
    <>
      <Suspense>
        <FlashToast messages={{ saved: "Příspěvek uložen" }} />
      </Suspense>
      <PageHeader
        title="Příspěvky"
        description={`${posts.length} celkem`}
        actions={
          <ButtonLink href="/studio/posts/new">
            <Plus /> Nový příspěvek
          </ButtonLink>
        }
      />
      {posts.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="Zatím žádné příspěvky"
          description="Napiš první příspěvek — třeba představení toho, co budeš na FirstStep tvořit."
          action={<ButtonLink href="/studio/posts/new">Napsat příspěvek</ButtonLink>}
        />
      ) : (
        <Card className="divide-y divide-border overflow-hidden">
          {posts.map((p) => {
            const scheduled = p.publishedAt > now;
            return (
              <div key={p.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:px-5">
                <div className="flex min-w-0 flex-1 items-center gap-4">
                  <div className="relative hidden size-14 shrink-0 overflow-hidden rounded-xl bg-muted sm:block">
                    {p.images[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.images[0]} alt="" className="absolute inset-0 size-full object-cover" />
                    ) : (
                      <div className="grid size-full place-items-center text-muted-fg">
                        <FileText className="size-5" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      {p.isPinned && <Pin className="size-3.5 shrink-0 text-brand" />}
                      <Link href={`/posts/${p.id}`} className="truncate font-medium hover:underline">
                        {p.title}
                      </Link>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-fg">
                      {scheduled ? (
                        <Badge variant="warning">
                          <CalendarClock /> Naplánováno na {formatDate(p.publishedAt)}
                        </Badge>
                      ) : (
                        <span>{formatDate(p.publishedAt)}</span>
                      )}
                      <AccessBadge access={p.access} tierName={p.minTier?.name} />
                      <span className="inline-flex items-center gap-1">
                        <Heart className="size-3" /> {p.likeCount}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MessageSquare className="size-3" /> {p.commentCount}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <ButtonLink href={`/posts/${p.id}`} variant="ghost" size="icon-sm" aria-label="Zobrazit">
                    <Eye />
                  </ButtonLink>
                  <ActionButton
                    variant="ghost"
                    size="icon-sm"
                    aria-label={p.isPinned ? "Odepnout" : "Připnout"}
                    action={togglePinAction.bind(null, p.id)}
                    successMessage={p.isPinned ? "Odepnuto" : "Připnuto na stránku"}
                  >
                    {p.isPinned ? <PinOff /> : <Pin />}
                  </ActionButton>
                  <ButtonLink href={`/studio/posts/${p.id}`} variant="outline" size="sm">
                    <Pencil /> Upravit
                  </ButtonLink>
                  <ActionButton
                    variant="danger-ghost"
                    size="sm"
                    action={deletePostAction.bind(null, p.id)}
                    confirm="Opravdu smazat?"
                    successMessage="Příspěvek smazán"
                    aria-label="Smazat"
                  >
                    <Trash2 />
                  </ActionButton>
                </div>
              </div>
            );
          })}
        </Card>
      )}
    </>
  );
}
