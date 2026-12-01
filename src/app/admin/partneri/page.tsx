import { asc, eq, sql } from "drizzle-orm";
import { ExternalLink, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import { deletePartnerAction } from "@/actions/admin";
import { PartnerEditToggle, PartnerForm } from "@/components/admin/partner-form";
import { ActionButton } from "@/components/common/action-button";
import { PartnerLogo } from "@/components/offers/partner-logo";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { db } from "@/lib/db";
import { offers, partners } from "@/lib/db/schema";
import { safeHref } from "@/lib/utils";

export const metadata: Metadata = { title: "Partneři · Administrace" };

export default async function PartnersPage() {
  const rows = await db
    .select({ partner: partners, offerCount: sql<number>`count(${offers.id})`.mapWith(Number) })
    .from(partners)
    .leftJoin(offers, eq(offers.partnerId, partners.id))
    .groupBy(partners.id)
    .orderBy(asc(partners.name));

  return (
    <>
      <PageHeader title="Partneři" description="Firmy, jejichž nabídky v aplikaci zobrazuješ." />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_380px]">
        <div className="flex flex-col gap-3">
          {rows.map(({ partner: p, offerCount }) => (
            <Card key={p.id} className="flex flex-wrap items-center gap-4 p-4">
              <PartnerLogo partner={p} />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{p.name}</p>
                <p className="truncate text-xs text-muted-fg">
                  {offerCount} {offerCount === 1 ? "nabídka" : offerCount < 5 && offerCount > 0 ? "nabídky" : "nabídek"}
                  {p.website && (
                    <>
                      {" · "}
                      <a href={safeHref(p.website)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-fg">
                        {p.website.replace(/^https?:\/\//, "")} <ExternalLink className="size-3" />
                      </a>
                    </>
                  )}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <PartnerEditToggle partner={p} />
                {offerCount === 0 && (
                  <ActionButton
                    variant="danger-ghost"
                    size="icon-sm"
                    aria-label="Smazat partnera"
                    action={deletePartnerAction.bind(null, p.id)}
                    confirm="Smazat?"
                    successMessage="Partner smazán"
                  >
                    <Trash2 />
                  </ActionButton>
                )}
              </div>
            </Card>
          ))}
        </div>
        <Card className="xl:sticky xl:top-24 xl:self-start">
          <CardHeader>
            <CardTitle>Nový partner</CardTitle>
          </CardHeader>
          <CardContent>
            <PartnerForm />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
