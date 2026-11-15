import type { Metadata } from "next";
import { PostEditor } from "@/components/forms/post-editor";
import { PageHeader } from "@/components/ui/page-header";
import { requireCreator } from "@/lib/auth";
import { getCreatorTiers } from "@/lib/queries";

export const metadata: Metadata = { title: "Nový příspěvek · Studio" };

export default async function NewPostPage() {
  const { creator } = await requireCreator();
  const tiers = await getCreatorTiers(creator.id);
  return (
    <>
      <PageHeader title="Nový příspěvek" description="Sdílej novinky, zákulisí nebo exkluzivní obsah se svými členy." />
      <PostEditor tiers={tiers.map((t) => ({ id: t.id, name: t.name, price: t.price }))} />
    </>
  );
}
