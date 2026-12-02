import { Check, Eye, EyeOff, Lightbulb, Ticket, X } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { setCodeStatusAction, setSuggestionStatusAction } from "@/actions/referrals";
import { ActionButton } from "@/components/common/action-button";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { formatDate } from "@/lib/format";
import { listCodes, listSuggestions } from "@/lib/referrals";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Kódy a návrhy · Administrace" };

const SUGGESTION_STATUS = {
  new: { label: "Nový", variant: "brand" },
  added: { label: "Přidáno", variant: "success" },
  declined: { label: "Zamítnuto", variant: "default" },
} as const;

export default async function AdminCodesPage() {
  const [codes, suggestions] = await Promise.all([listCodes(), listSuggestions()]);
  const hidden = codes.filter((c) => c.status === "hidden").length;
  const fresh = suggestions.filter((s) => s.status === "new").length;

  return (
    <>
      <PageHeader title="Kódy a návrhy" description={`${codes.length} kódů od komunity · ${hidden} skrytých · ${fresh} nových návrhů`} />

      <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
        <Lightbulb className="size-5 text-warning" /> Návrhy programů
      </h2>
      {suggestions.length === 0 ? (
        <EmptyState icon={Lightbulb} title="Žádné návrhy" description="Uživatelé můžou navrhnout službu s bonusem za doporučení." />
      ) : (
        <Card className="mb-10 divide-y divide-border overflow-hidden">
          {suggestions.map((s) => {
            const st = SUGGESTION_STATUS[s.status];
            return (
              <div key={s.id} className={cn("flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:px-5", s.status !== "new" && "opacity-70")}>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {s.name} <Badge variant={st.variant}>{st.label}</Badge>
                  </p>
                  {s.bonus && <p className="mt-0.5 text-sm text-muted-fg">{s.bonus}</p>}
                  <p className="mt-0.5 truncate text-xs text-muted-fg">
                    {formatDate(s.createdAt)}
                    {s.url && (
                      <>
                        {" · "}
                        <a href={s.url} target="_blank" rel="noopener noreferrer" className="hover:underline">
                          {s.url}
                        </a>
                      </>
                    )}
                  </p>
                </div>
                {s.status === "new" && (
                  <div className="flex shrink-0 gap-1">
                    <ButtonLink href="/admin/nabidky/nova" variant="outline" size="sm">
                      Vytvořit nabídku
                    </ButtonLink>
                    <ActionButton
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Označit jako přidané"
                      action={setSuggestionStatusAction.bind(null, s.id, "added")}
                      successMessage="Označeno jako přidané"
                    >
                      <Check />
                    </ActionButton>
                    <ActionButton
                      variant="danger-ghost"
                      size="icon-sm"
                      aria-label="Zamítnout"
                      action={setSuggestionStatusAction.bind(null, s.id, "declined")}
                      successMessage="Návrh zamítnut"
                    >
                      <X />
                    </ActionButton>
                  </div>
                )}
              </div>
            );
          })}
        </Card>
      )}

      <h2 className="mt-10 mb-3 flex items-center gap-2 text-lg font-semibold">
        <Ticket className="size-5 text-brand" /> Kódy od komunity
      </h2>
      {codes.length === 0 ? (
        <EmptyState icon={Ticket} title="Zatím žádné kódy" description="Kódy přidávají uživatelé na stránce Moje kódy." />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-bg-subtle text-left text-xs text-muted-fg">
                <tr>
                  <th className="px-5 py-3 font-medium">Program</th>
                  <th className="px-5 py-3 font-medium">Kód / odkaz</th>
                  <th className="px-5 py-3 font-medium">Uživatel</th>
                  <th className="px-5 py-3 text-right font-medium">Nahlášeno</th>
                  <th className="px-5 py-3 font-medium">Stav</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {codes.map((c) => (
                  <tr key={c.id} className={cn(c.status === "hidden" && "opacity-60")}>
                    <td className="px-5 py-3">
                      <Link href={`/nabidky/${c.offer.slug}`} className="font-medium hover:underline">
                        {c.offer.title}
                      </Link>
                    </td>
                    <td className="max-w-56 truncate px-5 py-3 font-mono text-xs">{c.code ?? c.url}</td>
                    <td className="px-5 py-3">
                      <Link href={`/admin/uzivatele?q=${encodeURIComponent(c.user.email)}`} className="hover:underline">
                        {c.user.name}
                      </Link>
                    </td>
                    <td className="px-5 py-3 text-right tabular-nums">{c.reports}</td>
                    <td className="px-5 py-3">
                      {c.status === "active" ? <Badge variant="success">Aktivní</Badge> : <Badge variant="danger">Skrytý</Badge>}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <ActionButton
                        variant="ghost"
                        size="icon-sm"
                        aria-label={c.status === "active" ? "Skrýt kód" : "Obnovit kód"}
                        action={setCodeStatusAction.bind(null, c.id, c.status === "active" ? "hidden" : "active")}
                        successMessage={c.status === "active" ? "Kód skryt" : "Kód obnoven"}
                      >
                        {c.status === "active" ? <EyeOff /> : <Eye />}
                      </ActionButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </>
  );
}
