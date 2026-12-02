import { ArrowLeft, CalendarClock, Clock, Gauge, Info, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cancelClaimAction } from "@/actions/offers";
import { ActionButton } from "@/components/common/action-button";
import { ClaimStatusBadge } from "@/components/offers/claim-status";
import { ClaimTimeline } from "@/components/offers/claim-timeline";
import { OfferCard } from "@/components/offers/offer-card";
import { PartnerLogo } from "@/components/offers/partner-logo";
import { StartOfferButton } from "@/components/offers/start-offer-button";
import { SubmitClaimForm } from "@/components/offers/submit-claim-form";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getCurrentUser } from "@/lib/auth";
import { category, DIFFICULTY_LABEL } from "@/lib/constants";
import { daysLeft, formatDate, formatDuration, formatMoney } from "@/lib/format";
import { getOfferBySlug, getOffers, getUserClaim } from "@/lib/offers";
import { countActiveCodes, getAssignedCode } from "@/lib/referrals";
import { CopyField } from "@/components/common/copy-field";
import { BonusBreakdown } from "@/components/referrals/bonus-breakdown";
import { CommunityCode } from "@/components/referrals/community-code";
import { MyCodeForm } from "@/components/referrals/my-code-form";

export async function generateMetadata({ params }: PageProps<"/nabidky/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const offer = await getOfferBySlug(slug);
  if (!offer) return { title: "Nabídka nenalezena" };
  return { title: `${offer.title} — bonus až ${formatMoney(offer.reward + offer.serviceBonus)}`, description: offer.summary };
}

export default async function OfferPage({ params }: PageProps<"/nabidky/[slug]">) {
  const { slug } = await params;
  const offer = await getOfferBySlug(slug);
  if (!offer) notFound();
  const user = await getCurrentUser();
  const claim = user ? await getUserClaim(user.id, offer.id) : null;
  const expired = !offer.isActive || (offer.endsAt != null && offer.endsAt < new Date());
  if (expired && !claim && user?.role !== "admin") notFound();

  const similar = (await getOffers({ userId: user?.id, category: offer.category, onlyAvailable: true, limit: 4 }))
    .filter((o) => o.id !== offer.id)
    .slice(0, 3);
  const [assigned, availableCodes] = offer.allowCommunityCodes
    ? await Promise.all([user ? getAssignedCode(offer.id, user.id) : Promise.resolve(null), countActiveCodes(offer.id)])
    : [null, 0];
  const left = offer.endsAt ? daysLeft(offer.endsAt) : null;
  const status = claim?.status ?? null;
  const reward = claim?.reward ?? offer.reward;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <Link href="/nabidky" className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-muted-fg hover:text-fg">
        <ArrowLeft className="size-4" /> Všechny bonusy
      </Link>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0">
          <div className="flex items-start gap-4">
            <PartnerLogo partner={offer.partner} size="lg" />
            <div className="min-w-0">
              <p className="text-sm text-muted-fg">
                {offer.partner.name} · {category(offer.category).emoji} {category(offer.category).label}
              </p>
              <h1 className="mt-1 text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-4xl">{offer.title}</h1>
            </div>
          </div>
          <p className="mt-5 text-lg text-muted-fg">{offer.summary}</p>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { icon: Clock, k: "Zabere", v: formatDuration(offer.timeMinutes) },
              { icon: Gauge, k: "Náročnost", v: DIFFICULTY_LABEL[offer.difficulty] },
              { icon: ShieldCheck, k: "Ověření do", v: `${offer.confirmDays} dnů` },
              offer.endsAt
                ? { icon: CalendarClock, k: left != null && left <= 14 ? `Zbývá ${left} dní` : "Platí do", v: formatDate(offer.endsAt) }
                : { icon: CalendarClock, k: "Platí do", v: "odvolání" },
            ].map((s) => (
              <div key={s.k} className="rounded-2xl border border-border bg-card p-4">
                <s.icon className="size-4 text-muted-fg" />
                <p className="mt-2 text-xs text-muted-fg">{s.k}</p>
                <p className="text-sm font-semibold">{s.v}</p>
              </div>
            ))}
          </div>

          {offer.steps.length > 0 && (
            <section className="mt-10">
              <h2 className="text-xl font-semibold tracking-tight">Jak bonus získat</h2>
              <ol className="mt-4 flex flex-col gap-3">
                {offer.steps.map((s, i) => (
                  <li key={i} className="flex gap-4 rounded-2xl border border-border bg-card p-4">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-soft text-sm font-semibold text-brand">
                      {i + 1}
                    </span>
                    <p className="pt-1 text-[15px]">{s}</p>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {offer.description && (
            <section className="mt-10">
              <h2 className="text-xl font-semibold tracking-tight">O službě</h2>
              <p className="mt-3 leading-relaxed whitespace-pre-line text-fg/85">{offer.description}</p>
            </section>
          )}

          {offer.terms && (
            <section className="mt-10 rounded-2xl bg-muted p-5">
              <h2 className="flex items-center gap-2 font-semibold">
                <Info className="size-4" /> Podmínky bonusu
              </h2>
              <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-muted-fg">{offer.terms}</p>
            </section>
          )}
        </div>

        {/* Sticky reward card */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <Card className="overflow-hidden">
            <div className="relative overflow-hidden bg-night px-6 py-6 text-on-night">
              <div className="absolute -top-12 -right-12 size-40 rounded-full bg-action opacity-30 blur-3xl" />
              <BonusBreakdown serviceBonus={offer.serviceBonus} reward={reward} partner={offer.partner.name} size="lg" className="relative" />
              <p className="relative mt-3 text-xs text-on-night-2">
                {offer.serviceBonus > 0 && (offer.serviceBonusNote ? `${offer.serviceBonusNote} ` : `Bonus ti pošle přímo ${offer.partner.name}. `)}
                {reward > 0 && "Bonus od nás přistane v peněžence po ověření."}
              </p>
            </div>
            <div className="flex flex-col gap-6 p-6">
              {(offer.referralCode || offer.allowCommunityCodes) && (
                <div className="flex flex-col gap-3">
                  {offer.referralCode && (
                    <div>
                      <p className="mb-2 text-sm font-semibold">Při registraci zadej doporučovací kód</p>
                      <CopyField value={offer.referralCode} label="Kopírovat" />
                    </div>
                  )}
                  {offer.allowCommunityCodes && (
                    <CommunityCode offerId={offer.id} initial={assigned} available={availableCodes} loggedIn={!!user} />
                  )}
                </div>
              )}
              {status && (
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Stav</span>
                  <ClaimStatusBadge status={status} />
                </div>
              )}

              {reward > 0 && <ClaimTimeline
                status={status}
                startedAt={claim?.startedAt}
                submittedAt={claim?.submittedAt}
                decidedAt={claim?.decidedAt}
                confirmDays={offer.confirmDays}
              />}

              {!user ? (
                <div className="flex flex-col gap-2">
                  <ButtonLink href={`/signup?next=${encodeURIComponent(`/nabidky/${offer.slug}`)}`} size="lg" className="w-full">
                    Zaregistruj se a získej bonus
                  </ButtonLink>
                  <p className="text-center text-xs text-muted-fg">
                    Už máš účet?{" "}
                    <Link href={`/login?next=${encodeURIComponent(`/nabidky/${offer.slug}`)}`} className="font-medium text-brand hover:underline">
                      Přihlas se
                    </Link>
                  </p>
                </div>
              ) : status === null ? (
                <div className="flex flex-col gap-2">
                  <StartOfferButton offerId={offer.id} label={`Otevřít ${offer.partner.name} s doporučením`} />
                  <p className="text-center text-xs text-muted-fg">
                    Registraci dokonči přes tento odkaz{offer.referralCode ? " a se zadaným kódem" : ""}, jinak se doporučení nezapočítá.
                  </p>
                </div>
              ) : status === "started" ? (
                <div className="flex flex-col gap-4">
                  <div className="rounded-2xl bg-brand-soft/70 p-4 text-sm">
                    <p className="font-medium">Máš registraci hotovou?</p>
                    <p className="mt-1 text-muted-fg">
                      {reward > 0
                        ? "Až splníš podmínky, dej nám vědět a po ověření ti pošleme bonus od nás."
                        : "Dej nám vědět, ať víme, že doporučení funguje. Bonus ti pošle přímo služba."}
                    </p>
                  </div>
                  <SubmitClaimForm offerId={offer.id} requiresProof={offer.requiresProof} />
                  <div className="flex items-center justify-between gap-2 border-t border-border pt-4">
                    <StartOfferButton offerId={offer.id} label="Otevřít partnera znovu" variant="outline" className="h-10 text-sm" />
                  </div>
                  <ActionButton
                    variant="danger-ghost"
                    size="sm"
                    action={cancelClaimAction.bind(null, offer.id)}
                    confirm="Opravdu zrušit?"
                    successMessage="Výzva zrušena"
                  >
                    Nechci pokračovat
                  </ActionButton>
                </div>
              ) : status === "submitted" ? (
                <div className="rounded-2xl bg-[color-mix(in_oklch,var(--warning)_14%,transparent)] p-4 text-sm">
                  <p className="font-medium">Ověřujeme u partnera ⏳</p>
                  <p className="mt-1 text-muted-fg">
                    Obvykle to trvá do {offer.confirmDays} dnů. Jakmile bude hotovo, pošleme ti oznámení a peníze přistanou
                    v peněžence.
                  </p>
                </div>
              ) : status === "approved" ? (
                <div className="flex flex-col gap-3">
                  <div className="rounded-2xl bg-brand-soft p-4 text-sm">
                    <p className="font-medium">Hotovo! 🎉</p>
                    <p className="mt-1 text-muted-fg">
                      {reward > 0 ? `Bonus ${formatMoney(reward)} od nás je ve tvé peněžence.` : "Registrace je potvrzená."}
                      {offer.serviceBonus > 0 && ` Bonus od ${offer.partner.name} ti pošle služba.`}
                    </p>
                  </div>
                  <ButtonLink href="/penezenka" variant="outline" className="w-full">
                    Do peněženky
                  </ButtonLink>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  <div className="rounded-2xl bg-[color-mix(in_oklch,var(--danger)_10%,transparent)] p-4 text-sm">
                    <p className="font-medium text-danger">Výzvu se nepodařilo ověřit</p>
                    {claim?.adminNote && <p className="mt-1 text-muted-fg">{claim.adminNote}</p>}
                  </div>
                  <p className="text-sm text-muted-fg">Myslíš, že je to chyba? Pošli ji znovu s lepším důkazem.</p>
                  <SubmitClaimForm offerId={offer.id} requiresProof={offer.requiresProof} />
                </div>
              )}
            </div>
          </Card>
          {expired && <p className="mt-3 text-center text-xs text-muted-fg">Tato nabídka už není aktivní.</p>}
          {user && offer.allowCommunityCodes && (
            <div className="mt-4 rounded-3xl border border-border bg-card p-5">
              <MyCodeForm offerId={offer.id} compact />
            </div>
          )}
        </div>
      </div>

      {similar.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-5 text-xl font-semibold tracking-tight">Podobné bonusy</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {similar.map((o) => (
              <OfferCard key={o.id} offer={o} />
            ))}
          </div>
        </section>
      )}

      <p className="mt-10 text-center text-xs text-muted-fg">
        {offer.reward > 0
          ? `Bonus od služby posílá přímo ${offer.partner.name}, bonus od nás vyplácí FirstStep z provize od partnera.`
          : `Bonus posílá přímo ${offer.partner.name} podle podmínek svého doporučovacího programu.`}{" "}
        Za registraci nic neplatíš.
      </p>
    </div>
  );
}
