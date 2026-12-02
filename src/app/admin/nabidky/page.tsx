import { desc, eq, sql } from "drizzle-orm";
import { Eye, EyeOff, Gift, Pencil, Plus, Star, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { deleteOfferAction, setOfferActiveAction } from "@/actions/admin";
import { ActionButton } from "@/components/common/action-button";
import { FlashToast } from "@/components/common/flash-toast";
import { PartnerLogo } from "@/components/offers/partner-logo";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { category } from "@/lib/constants";
import { db } from "@/lib/db";
import { claims, offers, partners } from "@/lib/db/schema";
import { formatDate, formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Nabídky · Administrace" };

export default async function AdminOffersPage() {
  const rows = await db
    .select({
      offer: offers,
      partner: { name: partners.name, color: partners.color, logoUrl: partners.logoUrl },
      started: sql<number>`count(${claims.id})`.mapWith(Number),
      submitted: sql<number>`sum(case when ${claims.status} = 'submitted' then 1 else 0 end)`.mapWith(Number),
      approved: sql<number>`sum(case when ${claims.status} = 'approved' then 1 else 0 end)`.mapWith(Number),
    })
    .from(offers)
    .innerJoin(partners, eq(partners.id, offers.partnerId))
    .leftJoin(claims, eq(claims.offerId, offers.id))
    .groupBy(offers.id)
    .orderBy(desc(offers.isActive), desc(offers.createdAt));
  const now = new Date();

  return (
    <>
      <Suspense>
        <FlashToast messages={{ saved: "Nabídka uložena" }} />
      </Suspense>
      <PageHeader
        title="Nabídky"
        description={`${rows.length} celkem · ${rows.filter((r) => r.offer.isActive).length} aktivních`}
        actions={
          <ButtonLink href="/admin/nabidky/nova">
            <Plus /> Nová nabídka
          </ButtonLink>
        }
      />
      {rows.length === 0 ? (
        <EmptyState icon={Gift} title="Zatím žádné nabídky" action={<ButtonLink href="/admin/nabidky/nova">Vytvořit nabídku</ButtonLink>} />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-bg-subtle text-left text-xs text-muted-fg">
                <tr>
                  <th className="px-5 py-3 font-medium">Nabídka</th>
                  <th className="px-5 py-3 text-right font-medium">Bonus</th>
                  <th className="px-5 py-3 text-right font-medium">Zahájeno</th>
                  <th className="px-5 py-3 text-right font-medium">Čeká</th>
                  <th className="px-5 py-3 text-right font-medium">Schváleno</th>
                  <th className="px-5 py-3 font-medium">Stav</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map(({ offer: o, partner, started, submitted, approved }) => {
                  const expired = o.endsAt != null && o.endsAt < now;
                  return (
                    <tr key={o.id} className={cn(!o.isActive && "opacity-60")}>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <PartnerLogo partner={partner} size="sm" />
                          <div className="min-w-0">
                            <Link href={`/admin/nabidky/${o.id}`} className="flex items-center gap-1.5 font-medium hover:underline">
                              {o.isFeatured && <Star className="size-3.5 shrink-0 fill-current text-warning" />}
                              <span className="truncate">{o.title}</span>
                            </Link>
                            <p className="text-xs text-muted-fg">
                              {partner.name} · {category(o.category).short}
                              {o.endsAt && ` · do ${formatDate(o.endsAt)}`}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap">
                        <span className="font-semibold text-money">{formatMoney(o.reward + o.serviceBonus)}</span>
                        <span className="block text-xs text-muted-fg">{o.reward > 0 ? `od nás ${formatMoney(o.reward)}` : "jen od služby"}</span>
                      </td>
                      <td className="px-5 py-3 text-right tabular-nums">{started}</td>
                      <td className="px-5 py-3 text-right tabular-nums">{submitted || 0}</td>
                      <td className="px-5 py-3 text-right font-medium tabular-nums">{approved || 0}</td>
                      <td className="px-5 py-3">
                        {expired ? <Badge>Skončila</Badge> : o.isActive ? <Badge variant="success">Aktivní</Badge> : <Badge>Skrytá</Badge>}
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex justify-end gap-1">
                          <ActionButton
                            variant="ghost"
                            size="icon-sm"
                            aria-label={o.isActive ? "Skrýt" : "Zveřejnit"}
                            action={setOfferActiveAction.bind(null, o.id, !o.isActive)}
                            successMessage={o.isActive ? "Nabídka skryta" : "Nabídka zveřejněna"}
                          >
                            {o.isActive ? <EyeOff /> : <Eye />}
                          </ActionButton>
                          <ButtonLink href={`/admin/nabidky/${o.id}`} variant="ghost" size="icon-sm" aria-label="Upravit">
                            <Pencil />
                          </ButtonLink>
                          <ActionButton
                            variant="danger-ghost"
                            size="icon-sm"
                            aria-label="Smazat"
                            action={deleteOfferAction.bind(null, o.id)}
                            confirm="Smazat?"
                            successMessage="Nabídka smazána"
                          >
                            <Trash2 />
                          </ActionButton>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </>
  );
}
