import { Archive, ArchiveRestore, Check, Layers, Pencil, Plus, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { deleteTierAction, setTierArchivedAction } from "@/actions/studio";
import { ActionButton } from "@/components/common/action-button";
import { FlashToast } from "@/components/common/flash-toast";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { requireCreator } from "@/lib/auth";
import { formatPrice, plural } from "@/lib/format";
import { getCreatorTiers } from "@/lib/queries";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Úrovně · Studio" };

export default async function TiersPage() {
  const { creator } = await requireCreator();
  const tiers = await getCreatorTiers(creator.id, true);
  const active = tiers.filter((t) => !t.isArchived);
  const archived = tiers.filter((t) => t.isArchived);

  return (
    <>
      <Suspense>
        <FlashToast messages={{ saved: "Úroveň uložena" }} />
      </Suspense>
      <PageHeader
        title="Členské úrovně"
        description="Nabídni fanouškům různé způsoby, jak tě podpořit."
        actions={
          <ButtonLink href="/studio/tiers/new">
            <Plus /> Nová úroveň
          </ButtonLink>
        }
      />
      {tiers.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="Zatím žádné úrovně"
          description="Většina tvůrců začíná se 2–3 úrovněmi, např. za 99, 249 a 599 Kč."
          action={<ButtonLink href="/studio/tiers/new">Vytvořit první úroveň</ButtonLink>}
        />
      ) : (
        <div className="flex flex-col gap-8">
          <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
            {active.map((t) => (
              <TierAdminCard key={t.id} tier={t} accent={creator.accentColor} />
            ))}
          </div>
          {archived.length > 0 && (
            <div>
              <h2 className="mb-3 text-sm font-semibold text-muted-fg">Archivované</h2>
              <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
                {archived.map((t) => (
                  <TierAdminCard key={t.id} tier={t} accent={creator.accentColor} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}

function TierAdminCard({
  tier,
  accent,
}: {
  tier: Awaited<ReturnType<typeof getCreatorTiers>>[number];
  accent: string;
}) {
  return (
    <Card className={cn("flex flex-col p-5", tier.isArchived && "opacity-70")}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="size-2.5 rounded-full" style={{ background: accent }} />
            <h3 className="font-semibold">{tier.name}</h3>
            {tier.isArchived && <Badge>Archivováno</Badge>}
          </div>
          <p className="mt-1 text-2xl font-semibold tracking-tight">
            {formatPrice(tier.price)} <span className="text-sm font-normal text-muted-fg">/ měsíc</span>
          </p>
        </div>
        <Badge variant="brand">
          {tier.memberCount} {plural(tier.memberCount, ["člen", "členové", "členů"])}
        </Badge>
      </div>
      {tier.description && <p className="mt-3 line-clamp-2 text-sm text-muted-fg">{tier.description}</p>}
      {tier.benefits.length > 0 && (
        <ul className="mt-3 space-y-1.5 text-sm">
          {tier.benefits.slice(0, 4).map((b, i) => (
            <li key={i} className="flex gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-muted-fg" />
              <span className="line-clamp-1">{b}</span>
            </li>
          ))}
          {tier.benefits.length > 4 && <li className="pl-6 text-xs text-muted-fg">+ {tier.benefits.length - 4} další</li>}
        </ul>
      )}
      <p className="mt-3 text-xs text-muted-fg">
        Měsíčně {formatPrice(tier.price * tier.memberCount)}
        {tier.maxMembers ? ` · limit ${tier.maxMembers} míst` : ""}
      </p>
      <div className="mt-auto flex flex-wrap gap-2 pt-5">
        <ButtonLink href={`/studio/tiers/${tier.id}`} variant="outline" size="sm">
          <Pencil /> Upravit
        </ButtonLink>
        {tier.isArchived ? (
          <ActionButton
            variant="ghost"
            size="sm"
            action={setTierArchivedAction.bind(null, tier.id, false)}
            successMessage="Úroveň obnovena"
          >
            <ArchiveRestore /> Obnovit
          </ActionButton>
        ) : (
          <ActionButton
            variant="ghost"
            size="sm"
            action={setTierArchivedAction.bind(null, tier.id, true)}
            confirm="Opravdu archivovat?"
            successMessage="Úroveň archivována — stávající členové ji ponechají"
          >
            <Archive /> Archivovat
          </ActionButton>
        )}
        {tier.memberCount === 0 && (
          <ActionButton
            variant="danger-ghost"
            size="sm"
            action={deleteTierAction.bind(null, tier.id)}
            confirm="Opravdu smazat?"
            successMessage="Úroveň smazána"
          >
            <Trash2 /> Smazat
          </ActionButton>
        )}
      </div>
    </Card>
  );
}
