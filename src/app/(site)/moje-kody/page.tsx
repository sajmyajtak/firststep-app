import { and, asc, eq } from "drizzle-orm";
import { EyeOff, Ticket, Trash2, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { removeMyCodeAction } from "@/actions/referrals";
import { ActionButton } from "@/components/common/action-button";
import { MyCodeForm } from "@/components/referrals/my-code-form";
import { SuggestProgram } from "@/components/referrals/suggest-program";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { offers } from "@/lib/db/schema";
import { formatMoney } from "@/lib/format";
import { activeOfferWhere } from "@/lib/offers";
import { getUserCodes } from "@/lib/referrals";

export const metadata: Metadata = { title: "Moje kódy" };

export default async function MyCodesPage() {
  const user = await requireUser("/moje-kody");
  const [codes, programs] = await Promise.all([
    getUserCodes(user.id),
    db
      .select({ id: offers.id, title: offers.title })
      .from(offers)
      .where(and(activeOfferWhere(), eq(offers.allowCommunityCodes, true)))
      .orderBy(asc(offers.title)),
  ]);
  const totalUses = codes.reduce((s, c) => s + c.uses, 0);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="relative overflow-hidden rounded-[2rem] bg-night px-6 py-8 text-on-night sm:px-10">
        <div className="pointer-events-none absolute -top-20 -right-10 size-64 rounded-full bg-action opacity-20 blur-3xl" />
        <p className="text-sm font-semibold text-action">Moje kódy</p>
        <h1 className="relative mt-2 max-w-xl text-3xl font-bold tracking-tight sm:text-4xl">Vydělávej na svých doporučeních</h1>
        <p className="relative mt-3 max-w-xl text-on-night-2">
          Máš účet v bance nebo aplikaci s bonusem za doporučení? Přidej svůj kód. Nováčkům ho budeme nabízet po řadě s
          ostatními a bonus za každé doporučení ti pošle přímo služba.
        </p>
        <div className="relative mt-6 flex gap-6 text-sm">
          <span>
            <strong className="text-2xl">{codes.length}</strong>{" "}
            <span className="text-on-night-2">{codes.length === 1 ? "sdílený kód" : codes.length >= 2 && codes.length <= 4 ? "sdílené kódy" : "sdílených kódů"}</span>
          </span>
          <span>
            <strong className="text-2xl">{totalUses}</strong> <span className="text-on-night-2">× přidělen nováčkům</span>
          </span>
        </div>
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Přidat kód</CardTitle>
        </CardHeader>
        <CardContent>
          {programs.length ? (
            <MyCodeForm programs={programs} />
          ) : (
            <p className="text-sm text-muted-fg">Zatím žádný program nesdílení kódů nepovoluje.</p>
          )}
        </CardContent>
      </Card>

      <h2 className="mt-10 mb-4 text-xl font-bold tracking-tight">Sdílené kódy</h2>
      {codes.length === 0 ? (
        <EmptyState icon={Ticket} title="Zatím žádné kódy" description="Přidej první a začni dostávat bonusy za doporučení." />
      ) : (
        <Card className="divide-y divide-border overflow-hidden">
          {codes.map((c) => (
            <div key={c.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:px-5">
              <div className="min-w-0 flex-1">
                <Link href={`/nabidky/${c.offerSlug}`} className="font-semibold hover:underline">
                  {c.offerTitle}
                </Link>
                <p className="mt-0.5 truncate font-mono text-sm text-muted-fg">{c.code ?? c.url}</p>
                {c.serviceBonus > 0 && <p className="mt-0.5 text-xs text-muted-fg">Nováček dostane {formatMoney(c.serviceBonus)} od služby</p>}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {c.status === "hidden" ? (
                  <Badge variant="danger">
                    <EyeOff /> Skrytý (nahlášen)
                  </Badge>
                ) : c.reports > 0 ? (
                  <Badge variant="warning">{c.reports}× nahlášen</Badge>
                ) : null}
                <Badge variant="brand">
                  <Users /> {c.uses}×
                </Badge>
                <ActionButton
                  variant="danger-ghost"
                  size="icon-sm"
                  aria-label="Odebrat kód"
                  action={removeMyCodeAction.bind(null, c.id)}
                  confirm="Odebrat?"
                  successMessage="Kód odebrán"
                >
                  <Trash2 />
                </ActionButton>
              </div>
            </div>
          ))}
        </Card>
      )}

      <div className="mt-10">
        <SuggestProgram />
      </div>
    </div>
  );
}
