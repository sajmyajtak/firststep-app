import { and, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TierEditor } from "@/components/forms/tier-editor";
import { PageHeader } from "@/components/ui/page-header";
import { requireCreator } from "@/lib/auth";
import { db } from "@/lib/db";
import { tiers } from "@/lib/db/schema";

export const metadata: Metadata = { title: "Upravit úroveň · Studio" };

export default async function EditTierPage({ params }: PageProps<"/studio/tiers/[id]">) {
  const { id } = await params;
  const { creator } = await requireCreator();
  const tier = await db.query.tiers.findFirst({ where: and(eq(tiers.id, id), eq(tiers.creatorId, creator.id)) });
  if (!tier) notFound();
  return (
    <>
      <PageHeader
        title="Upravit úroveň"
        description="Úpravy se hned projeví na tvé veřejné stránce."
      />
      <TierEditor accent={creator.accentColor} tier={tier} />
    </>
  );
}
