import { asc } from "drizzle-orm";
import { Building2 } from "lucide-react";
import type { Metadata } from "next";
import { OfferForm } from "@/components/admin/offer-form";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { db } from "@/lib/db";
import { partners } from "@/lib/db/schema";

export const metadata: Metadata = { title: "Nová nabídka · Administrace" };

export default async function NewOfferPage() {
  const list = await db.query.partners.findMany({ orderBy: asc(partners.name) });
  return (
    <>
      <PageHeader title="Nová nabídka" />
      {list.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="Nejdřív přidej partnera"
          description="Každá nabídka patří k nějakému partnerovi (banka, operátor, e-shop…)."
          action={<ButtonLink href="/admin/partneri">Přidat partnera</ButtonLink>}
        />
      ) : (
        <OfferForm partners={list} />
      )}
    </>
  );
}
