import { desc, eq } from "drizzle-orm";
import { CalendarClock, Compass, CreditCard, Receipt } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  cancelMembershipAction,
  leaveCreatorAction,
  resumeMembershipAction,
} from "@/actions/membership";
import { ActionButton } from "@/components/common/action-button";
import { Cover } from "@/components/content/cover";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { effectiveTierPrice } from "@/lib/access";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { creators, memberships, payments, tiers } from "@/lib/db/schema";
import { formatDate, formatPrice } from "@/lib/format";
import { processDemoRenewals } from "@/lib/payments";

export const metadata: Metadata = { title: "Moje členství" };

export default async function MembershipsPage() {
  const user = await requireUser("/memberships");
  await processDemoRenewals({ userId: user.id });

  const [rows, history] = await Promise.all([
    db.query.memberships.findMany({
      where: eq(memberships.userId, user.id),
      with: { creator: true, tier: true },
      orderBy: desc(memberships.updatedAt),
    }),
    db
      .select({
        id: payments.id,
        amount: payments.amount,
        createdAt: payments.createdAt,
        creatorName: creators.name,
        creatorSlug: creators.slug,
        tierName: tiers.name,
        provider: payments.provider,
      })
      .from(payments)
      .innerJoin(creators, eq(creators.id, payments.creatorId))
      .leftJoin(tiers, eq(tiers.id, payments.tierId))
      .where(eq(payments.userId, user.id))
      .orderBy(desc(payments.createdAt))
      .limit(50),
  ]);

  const paid = rows.filter((m) => m.tier && m.status === "active");
  const monthly = paid
    .filter((m) => !m.cancelAtPeriodEnd)
    .reduce((sum, m) => sum + (m.tier?.price ?? 0), 0);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader
        title="Moje členství"
        description="Spravuj předplatné u tvůrců, které podporuješ."
        actions={
          <ButtonLink href="/explore" variant="outline">
            <Compass /> Objevit další tvůrce
          </ButtonLink>
        }
      />

      {rows.length > 0 && (
        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          <Card className="p-5">
            <p className="text-sm text-muted-fg">Aktivní členství</p>
            <p className="mt-1 text-3xl font-semibold tracking-tight">{rows.length}</p>
          </Card>
          <Card className="p-5">
            <p className="text-sm text-muted-fg">Placená</p>
            <p className="mt-1 text-3xl font-semibold tracking-tight">{paid.length}</p>
          </Card>
          <Card className="p-5">
            <p className="text-sm text-muted-fg">Měsíčně podporuješ za</p>
            <p className="mt-1 text-3xl font-semibold tracking-tight">{formatPrice(monthly)}</p>
          </Card>
        </div>
      )}

      {rows.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="Zatím nikoho nepodporuješ"
          description="Najdi tvůrce, jejichž práce tě baví, a staň se jejich členem."
          action={<ButtonLink href="/explore">Objevit tvůrce</ButtonLink>}
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {rows.map((m) => {
            const activePaid = effectiveTierPrice({ ...m, tierPrice: m.tier?.price ?? null, tierName: m.tier?.name ?? null }) != null;
            return (
              <Card key={m.id} className="overflow-hidden">
                <Cover src={m.creator.coverUrl} accent={m.creator.accentColor} className="h-20" />
                <div className="px-5 pb-5">
                  <div className="flex items-end justify-between gap-3">
                    <Avatar src={m.creator.avatarUrl} name={m.creator.name} size="lg" ring className="-mt-7" />
                    {m.tier ? (
                      m.cancelAtPeriodEnd ? (
                        <Badge variant="warning">Končí</Badge>
                      ) : m.status === "past_due" ? (
                        <Badge variant="danger">Platba selhala</Badge>
                      ) : (
                        <Badge variant="success">Aktivní</Badge>
                      )
                    ) : (
                      <Badge>Zdarma</Badge>
                    )}
                  </div>
                  <Link href={`/${m.creator.slug}`} className="mt-3 block font-semibold hover:underline">
                    {m.creator.name}
                  </Link>
                  <p className="text-sm text-muted-fg">
                    {m.tier ? `${m.tier.name} · ${formatPrice(m.tier.price)} / měsíc` : "Bezplatné členství"}
                  </p>
                  {m.tier && m.currentPeriodEnd && (
                    <p className="mt-3 flex items-center gap-2 rounded-xl bg-muted px-3 py-2 text-xs text-muted-fg">
                      <CalendarClock className="size-4 shrink-0" />
                      {m.cancelAtPeriodEnd
                        ? `Přístup do ${formatDate(m.currentPeriodEnd)}, pak se změní na bezplatné.`
                        : `Další platba ${formatDate(m.currentPeriodEnd)}`}
                    </p>
                  )}
                  <div className="mt-4 flex flex-wrap gap-2">
                    <ButtonLink href={`/${m.creator.slug}#clenstvi`} variant="secondary" size="sm">
                      {m.tier ? "Změnit úroveň" : "Upgradovat"}
                    </ButtonLink>
                    {m.tier && activePaid && !m.cancelAtPeriodEnd && (
                      <ActionButton
                        variant="danger-ghost"
                        size="sm"
                        action={cancelMembershipAction.bind(null, m.id)}
                        confirm="Klikni znovu pro zrušení"
                        successMessage="Členství bude zrušeno ke konci období"
                      >
                        Zrušit členství
                      </ActionButton>
                    )}
                    {m.tier && m.cancelAtPeriodEnd && (
                      <ActionButton
                        variant="outline"
                        size="sm"
                        action={resumeMembershipAction.bind(null, m.id)}
                        successMessage="Členství obnoveno 🎉"
                      >
                        Obnovit
                      </ActionButton>
                    )}
                    {!m.tier && (
                      <ActionButton
                        variant="danger-ghost"
                        size="sm"
                        action={leaveCreatorAction.bind(null, m.creatorId)}
                        confirm="Opravdu přestat sledovat?"
                        successMessage="Už tohoto tvůrce nesleduješ"
                      >
                        Přestat sledovat
                      </ActionButton>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {history.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold tracking-tight">
            <Receipt className="size-5" /> Historie plateb
          </h2>
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-border bg-bg-subtle text-left text-xs text-muted-fg">
                  <tr>
                    <th className="px-5 py-3 font-medium">Datum</th>
                    <th className="px-5 py-3 font-medium">Tvůrce</th>
                    <th className="px-5 py-3 font-medium">Úroveň</th>
                    <th className="px-5 py-3 text-right font-medium">Částka</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {history.map((p) => (
                    <tr key={p.id}>
                      <td className="px-5 py-3 whitespace-nowrap text-muted-fg">{formatDate(p.createdAt)}</td>
                      <td className="px-5 py-3">
                        <Link href={`/${p.creatorSlug}`} className="font-medium hover:underline">
                          {p.creatorName}
                        </Link>
                      </td>
                      <td className="px-5 py-3 text-muted-fg">{p.tierName ?? "—"}</td>
                      <td className="px-5 py-3 text-right font-medium whitespace-nowrap tabular-nums">
                        {formatPrice(p.amount, true)}
                        {p.provider === "demo" && <span className="ml-1.5 text-xs text-muted-fg">(demo)</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </section>
      )}
    </div>
  );
}
