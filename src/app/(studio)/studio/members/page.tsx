import { Download, MessageCircle, Search, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { requireCreator } from "@/lib/auth";
import { formatDate, formatPrice } from "@/lib/format";
import { getMembers, type MemberFilter } from "@/lib/members";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Členové · Studio" };

const FILTERS: { id: MemberFilter; label: string }[] = [
  { id: "all", label: "Všichni" },
  { id: "paid", label: "Platící" },
  { id: "free", label: "Zdarma" },
  { id: "canceling", label: "Ruší" },
];

export default async function MembersPage({ searchParams }: PageProps<"/studio/members">) {
  const { creator } = await requireCreator();
  const sp = await searchParams;
  const filter = (FILTERS.find((f) => f.id === sp.filter)?.id ?? "all") as MemberFilter;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "";
  const members = await getMembers(creator.id, { filter, q: q || undefined });

  const href = (f: MemberFilter) => {
    const p = new URLSearchParams();
    if (f !== "all") p.set("filter", f);
    if (q) p.set("q", q);
    const s = p.toString();
    return s ? `/studio/members?${s}` : "/studio/members";
  };

  return (
    <>
      <PageHeader
        title="Členové"
        description="Lidé, kteří podporují tvou tvorbu."
        actions={
          <ButtonLink href="/studio/members/export" variant="outline" prefetch={false}>
            <Download /> Export CSV
          </ButtonLink>
        }
      />
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex rounded-full bg-muted p-1 text-sm">
          {FILTERS.map((f) => (
            <Link
              key={f.id}
              href={href(f.id)}
              className={cn(
                "rounded-full px-3.5 py-1.5 font-medium text-muted-fg transition-colors",
                filter === f.id && "bg-card text-fg shadow-sm",
              )}
            >
              {f.label}
            </Link>
          ))}
        </div>
        <form className="relative w-full sm:max-w-xs">
          {filter !== "all" && <input type="hidden" name="filter" value={filter} />}
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-fg" />
          <input
            name="q"
            defaultValue={q}
            placeholder="Hledat podle jména nebo e-mailu"
            className="h-10 w-full rounded-full border border-border bg-card pr-4 pl-10 text-sm focus:border-brand focus:outline-none"
          />
        </form>
      </div>

      {members.length === 0 ? (
        <EmptyState
          icon={Users}
          title={q || filter !== "all" ? "Nikdo neodpovídá filtru" : "Zatím žádní členové"}
          description={q || filter !== "all" ? "Zkus jiný filtr." : "Sdílej odkaz na svou stránku a pozvi první fanoušky."}
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-bg-subtle text-left text-xs text-muted-fg">
                <tr>
                  <th className="px-5 py-3 font-medium">Člen</th>
                  <th className="px-5 py-3 font-medium">Úroveň</th>
                  <th className="px-5 py-3 font-medium">Stav</th>
                  <th className="px-5 py-3 font-medium">Členem od</th>
                  <th className="px-5 py-3 text-right font-medium">Celkem zaplatil(a)</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {members.map((m) => (
                  <tr key={m.id} className="transition-colors hover:bg-muted/40">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar src={m.avatarUrl} name={m.name} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate font-medium">{m.name}</p>
                          <p className="truncate text-xs text-muted-fg">{m.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap">
                      {m.tierName ? (
                        <span>
                          {m.tierName} <span className="text-muted-fg">· {formatPrice(m.tierPrice ?? 0)}</span>
                        </span>
                      ) : (
                        <span className="text-muted-fg">Zdarma</span>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      {m.status === "past_due" ? (
                        <Badge variant="danger">Platba selhala</Badge>
                      ) : m.cancelAtPeriodEnd ? (
                        <Badge variant="warning">Ruší k {m.currentPeriodEnd ? formatDate(m.currentPeriodEnd) : "—"}</Badge>
                      ) : m.tierName ? (
                        <Badge variant="success">Aktivní</Badge>
                      ) : (
                        <Badge>Sleduje</Badge>
                      )}
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap text-muted-fg">{formatDate(m.createdAt)}</td>
                    <td className="px-5 py-3 text-right font-medium whitespace-nowrap tabular-nums">
                      {formatPrice(m.lifetime)}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <ButtonLink href={`/messages/${m.userId}`} variant="ghost" size="icon-sm" aria-label="Napsat zprávu">
                        <MessageCircle />
                      </ButtonLink>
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
