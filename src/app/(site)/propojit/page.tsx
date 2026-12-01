import { eq } from "drizzle-orm";
import { ArrowDownLeft, ArrowUpRight, Eye, FileSpreadsheet, Lock, Repeat, TrendingUp } from "lucide-react";
import type { Metadata } from "next";
import { InsightCard } from "@/components/insights/insight-card";
import { StatementUpload } from "@/components/insights/statement-upload";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth";
import { PILLARS } from "@/lib/constants";
import { db } from "@/lib/db";
import { bankTransactions } from "@/lib/db/schema";
import { formatMoney } from "@/lib/format";
import { analyze, SPEND_META, type SpendCategory } from "@/lib/insights";

export const metadata: Metadata = { title: "Moje platby" };

const monthName = new Intl.DateTimeFormat("cs-CZ", { month: "long", year: "numeric" });

export default async function SpendingPage() {
  const user = await requireUser("/propojit");
  const count = await db.$count(bankTransactions, eq(bankTransactions.userId, user.id));

  if (count === 0) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="relative overflow-hidden rounded-[2rem] bg-night px-6 py-10 text-on-night sm:px-12 sm:py-14">
          <div className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full bg-action opacity-20 blur-3xl" />
          <p className="text-sm font-semibold text-action">Moje platby</p>
          <h1 className="mt-2 max-w-2xl text-4xl leading-[1.05] font-bold tracking-tight text-balance sm:text-5xl">
            Ukaž mi výpis a řeknu ti, kde ti utíkají peníze.
          </h1>
          <p className="mt-4 max-w-xl text-on-night-2">
            Stáhni si v internetovém bankovnictví výpis za poslední 2–3 měsíce jako CSV a nahraj ho sem. Najdu pravidelné
            platby, podražení a nabídky, za které dostaneš odměnu.
          </p>
          <div className="mt-8 [&_button]:shadow-none">
            <StatementUpload hasData={false} />
          </div>
          <ul className="mt-10 grid gap-4 text-sm sm:grid-cols-3">
            {[
              { icon: Eye, t: "Jen čtu", d: "Z výpisu si beru datum, částku a popis. Nikam nic neposílám." },
              { icon: Lock, t: "Smažeš kdykoliv", d: "Jedním tlačítkem zmizí všechny nahrané platby." },
              { icon: FileSpreadsheet, t: "Každá banka", d: "Stačí CSV export, oddělovač i kódování poznám sám." },
            ].map((x) => (
              <li key={x.t} className="rounded-2xl bg-white/8 p-4">
                <x.icon className="size-5 text-action" />
                <p className="mt-2 font-semibold">{x.t}</p>
                <p className="mt-0.5 text-on-night-2">{x.d}</p>
              </li>
            ))}
          </ul>
        </div>
        <p className="mt-6 text-center text-xs text-muted-fg">
          Přímé napojení na banku (PSD2) vyžaduje licenci poskytovatele platebních služeb. Do té doby funguje import výpisu.
        </p>
      </div>
    );
  }

  const a = await analyze(user.id);
  const max = Math.max(1, ...a.categories.map((c) => c.monthly));
  const period =
    a.months.length > 1
      ? `${monthName.format(new Date(`${a.months[0]}-01`))} – ${monthName.format(new Date(`${a.months.at(-1)}-01`))}`
      : a.months[0]
        ? monthName.format(new Date(`${a.months[0]}-01`))
        : "";

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Moje platby</h1>
          <p className="mt-1 text-muted-fg">
            {a.lines} plateb · {period}
          </p>
        </div>
        <StatementUpload hasData variant="compact" />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="flex items-center gap-1.5 text-sm text-muted-fg">
            <ArrowDownLeft className="size-4" /> Příjmy měsíčně
          </p>
          <p className="mt-2 text-3xl font-bold tracking-tight">{formatMoney(a.monthlyIn)}</p>
        </Card>
        <Card className="p-5">
          <p className="flex items-center gap-1.5 text-sm text-muted-fg">
            <ArrowUpRight className="size-4" /> Výdaje měsíčně
          </p>
          <p className="mt-2 text-3xl font-bold tracking-tight">{formatMoney(a.monthlyOut)}</p>
        </Card>
        <Card className="bg-night p-5 text-on-night">
          <p className="flex items-center gap-1.5 text-sm text-on-night-2">
            <TrendingUp className="size-4" /> Zbývá měsíčně
          </p>
          <p className="mt-2 text-3xl font-bold tracking-tight">{formatMoney(a.monthlyIn - a.monthlyOut)}</p>
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1.25fr_1fr]">
        <section>
          <h2 className="mb-3 text-xl font-bold tracking-tight">Tipy pro tebe</h2>
          {a.insights.length === 0 ? (
            <Card className="p-6 text-sm text-muted-fg">Tvoje výdaje vypadají v pořádku. Zkusím to znovu s dalším výpisem.</Card>
          ) : (
            <div className="flex flex-col gap-6">
              {PILLARS.map((p) => {
                const list = a.insights.filter((i) => i.pillar === p.id);
                if (!list.length) return null;
                return (
                  <div key={p.id}>
                    <p className="mb-2 text-xs font-bold tracking-wide text-muted-fg uppercase">{p.label}</p>
                    <div className="flex flex-col gap-3">
                      {list.map((i) => (
                        <InsightCard key={i.id} insight={i} />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Kam jdou peníze</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3.5">
              {a.categories.map((c) => {
                const meta = SPEND_META[c.category as SpendCategory];
                return (
                  <div key={c.category}>
                    <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
                      <span>
                        <span className="mr-1.5">{meta.emoji}</span>
                        {meta.label}
                      </span>
                      <span className="font-semibold tabular-nums">{formatMoney(c.monthly)}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full bg-brand" style={{ width: `${(c.monthly / max) * 100}%` }} />
                    </div>
                  </div>
                );
              })}
              <p className="text-xs text-muted-fg">Průměr za měsíc, bez převodů na vlastní účty.</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Repeat className="size-4" /> Pravidelné platby
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-3">
              {a.recurring.length === 0 ? (
                <p className="text-sm text-muted-fg">Nenašel jsem žádné pravidelné platby.</p>
              ) : (
                <ul className="flex flex-col divide-y divide-border">
                  {a.recurring.map((r) => (
                    <li key={r.name} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{r.name}</p>
                        <p className="text-xs text-muted-fg">{SPEND_META[r.category].label}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {r.increased && <Badge variant="danger">podražilo</Badge>}
                        <span className="text-sm font-semibold tabular-nums">{formatMoney(r.last)}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
