import { ExternalLink, Plus } from "lucide-react";
import Link from "next/link";
import { SiteHeader } from "@/components/layout/site-header";
import { StudioNav } from "@/components/studio/studio-nav";
import { Avatar } from "@/components/ui/avatar";
import { ButtonLink } from "@/components/ui/button";
import { requireCreator } from "@/lib/auth";

export default async function StudioLayout({ children }: LayoutProps<"/studio">) {
  const { creator } = await requireCreator();
  return (
    <>
      <SiteHeader />
      <div className="mx-auto flex max-w-7xl gap-8 px-4 pb-28 sm:px-6 md:pb-12">
        <aside className="sticky top-16 hidden h-[calc(100dvh-4rem)] w-60 shrink-0 flex-col py-8 lg:flex">
          <Link
            href={`/${creator.slug}`}
            className="mb-6 flex items-center gap-3 rounded-2xl border border-border bg-card p-3 transition-colors hover:bg-muted"
          >
            <Avatar src={creator.avatarUrl} name={creator.name} size="md" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{creator.name}</p>
              <p className="flex items-center gap-1 truncate text-xs text-muted-fg">
                /{creator.slug} <ExternalLink className="size-3" />
              </p>
            </div>
          </Link>
          <StudioNav variant="sidebar" />
          <ButtonLink href="/studio/posts/new" className="mt-6">
            <Plus /> Nový příspěvek
          </ButtonLink>
        </aside>
        <div className="min-w-0 flex-1 py-6 sm:py-8">
          <div className="mb-6 lg:hidden">
            <StudioNav variant="tabs" />
          </div>
          {children}
        </div>
      </div>
    </>
  );
}
