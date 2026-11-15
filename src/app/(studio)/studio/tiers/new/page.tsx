import type { Metadata } from "next";
import { TierEditor } from "@/components/forms/tier-editor";
import { PageHeader } from "@/components/ui/page-header";
import { requireCreator } from "@/lib/auth";

export const metadata: Metadata = { title: "Nová úroveň · Studio" };

export default async function NewTierPage() {
  const { creator } = await requireCreator();
  return (
    <>
      <PageHeader title="Nová úroveň" description="Nastav cenu a benefity, které členové získají." />
      <TierEditor accent={creator.accentColor} />
    </>
  );
}
