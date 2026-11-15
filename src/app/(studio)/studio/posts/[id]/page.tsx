import { and, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PostEditor } from "@/components/forms/post-editor";
import { PageHeader } from "@/components/ui/page-header";
import { requireCreator } from "@/lib/auth";
import { db } from "@/lib/db";
import { posts } from "@/lib/db/schema";
import { getCreatorTiers } from "@/lib/queries";

export const metadata: Metadata = { title: "Upravit příspěvek · Studio" };

export default async function EditPostPage({ params }: PageProps<"/studio/posts/[id]">) {
  const { id } = await params;
  const { creator } = await requireCreator();
  const post = await db.query.posts.findFirst({
    where: and(eq(posts.id, id), eq(posts.creatorId, creator.id)),
  });
  if (!post) notFound();
  const tiers = await getCreatorTiers(creator.id);
  return (
    <>
      <PageHeader title="Upravit příspěvek" />
      <PostEditor tiers={tiers.map((t) => ({ id: t.id, name: t.name, price: t.price }))} post={post} />
    </>
  );
}
