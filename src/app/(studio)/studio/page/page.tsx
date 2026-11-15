import type { Metadata } from "next";
import { CreatorPageForm } from "@/components/forms/creator-page-form";
import { PageHeader } from "@/components/ui/page-header";
import { requireCreator } from "@/lib/auth";

export const metadata: Metadata = { title: "Moje stránka · Studio" };

export default async function CreatorPageSettings() {
  const { creator } = await requireCreator();
  return (
    <div className="max-w-3xl">
      <PageHeader title="Moje stránka" description="Uprav, jak tvou stránku uvidí fanoušci." />
      <CreatorPageForm creator={creator} key={creator.slug + creator.accentColor} />
    </div>
  );
}
