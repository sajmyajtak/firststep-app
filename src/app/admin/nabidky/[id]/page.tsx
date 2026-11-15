import { asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OfferForm } from "@/components/admin/offer-form";
import { ButtonLink } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { db } from "@/lib/db";
import { offers, partners } from "@/lib/db/schema";

export const metadata: Metadata = { title: "Upravit nabídku · Administrace" };

export default async function EditOfferPage({ params }: PageProps<"/admin/nabidky/[id]">) {
  const { id } = await params;
  const [offer, list] = await Promise.all([
    db.query.offers.findFirst({ where: eq(offers.id, id) }),
    db.query.partners.findMany({ orderBy: asc(partners.name) }),
  ]);
  if (!offer) notFound();
  return (
    <>
      <PageHeader
        title="Upravit nabídku"
        actions={
          <ButtonLink href={`/nabidky/${offer.slug}`} variant="outline">
            Zobrazit
          </ButtonLink>
        }
      />
      <OfferForm partners={list} offer={offer} />
    </>
  );
}
