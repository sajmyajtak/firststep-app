import { eq } from "drizzle-orm";
import { ArrowLeft, Check, CreditCard, FlaskConical, Lock, RefreshCw, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { checkoutAction } from "@/actions/membership";
import { FlashToast } from "@/components/common/flash-toast";
import { Cover } from "@/components/content/cover";
import { Avatar } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { SubmitButton } from "@/components/ui/submit-button";
import { effectiveTierPrice } from "@/lib/access";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { creators, tiers } from "@/lib/db/schema";
import { formatDate, formatPrice } from "@/lib/format";
import { addMonths, isStripeEnabled } from "@/lib/payments";
import { getViewerMembership } from "@/lib/queries";

export const metadata: Metadata = { title: "Dokončit členství" };

export default async function CheckoutPage({ params, searchParams }: PageProps<"/checkout/[tierId]">) {
  const { tierId } = await params;
  const sp = await searchParams;
  const user = await requireUser(`/checkout/${tierId}`);
  const tier = await db.query.tiers.findFirst({ where: eq(tiers.id, tierId) });
  if (!tier || tier.isArchived) notFound();
  const creator = await db.query.creators.findFirst({ where: eq(creators.id, tier.creatorId) });
  if (!creator) notFound();
  if (creator.userId === user.id) redirect(`/${creator.slug}`);

  const membership = await getViewerMembership(user.id, creator.id);
  const currentPrice = effectiveTierPrice(membership);
  const isSwitch = currentPrice != null && membership?.tierId !== tier.id;
  const stripe = isStripeEnabled();
  const accent = creator.accentColor;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <Suspense>
        <FlashToast />
      </Suspense>
      <Link
        href={`/${creator.slug}#clenstvi`}
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-muted-fg hover:text-fg"
      >
        <ArrowLeft className="size-4" /> Zpět na {creator.name}
      </Link>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <Card className="overflow-hidden">
          <Cover src={creator.coverUrl} accent={accent} className="h-28" />
          <div className="px-6 pb-6 sm:px-8 sm:pb-8">
            <Avatar src={creator.avatarUrl} name={creator.name} size="lg" ring className="-mt-7" />
            <p className="mt-3 text-sm text-muted-fg">Členství u tvůrce</p>
            <h1 className="text-2xl font-semibold tracking-tight">{creator.name}</h1>

            <div className="mt-6 rounded-2xl border border-border p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium tracking-wide text-muted-fg uppercase">Úroveň</p>
                  <p className="mt-1 text-lg font-semibold">{tier.name}</p>
                </div>
                <p className="text-right">
                  <span className="text-2xl font-semibold">{formatPrice(tier.price)}</span>
                  <span className="block text-xs text-muted-fg">měsíčně</span>
                </p>
              </div>
              {tier.description && <p className="mt-3 text-sm text-muted-fg">{tier.description}</p>}
              {tier.benefits.length > 0 && (
                <ul className="mt-4 space-y-2 text-sm">
                  {tier.benefits.map((b, i) => (
                    <li key={i} className="flex gap-2">
                      <Check className="mt-0.5 size-4 shrink-0" style={{ color: accent }} /> {b}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </Card>

        <Card className="flex flex-col p-6 sm:p-8">
          <h2 className="text-lg font-semibold tracking-tight">Shrnutí platby</h2>

          {sp.full && (
            <p className="mt-4 rounded-xl bg-[color-mix(in_oklch,var(--danger)_12%,transparent)] px-4 py-3 text-sm font-medium text-danger">
              Tato úroveň je bohužel plně obsazená.
            </p>
          )}

          {isSwitch && membership && (
            <div className="mt-4 rounded-xl bg-muted px-4 py-3 text-sm">
              Měníš úroveň <strong>{membership.tierName}</strong> ({formatPrice(currentPrice!)}) →{" "}
              <strong>{tier.name}</strong> ({formatPrice(tier.price)}).
            </div>
          )}

          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-fg">{tier.name} · měsíční členství</dt>
              <dd>{formatPrice(tier.price, true)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-fg">DPH</dt>
              <dd>v ceně</dd>
            </div>
            <div className="flex justify-between border-t border-border pt-3 text-base font-semibold">
              <dt>Dnes zaplatíš</dt>
              <dd>{formatPrice(tier.price, true)}</dd>
            </div>
          </dl>

          <ul className="mt-6 space-y-2.5 text-sm text-muted-fg">
            <li className="flex gap-2.5">
              <RefreshCw className="mt-0.5 size-4 shrink-0" />
              Další platba {formatDate(addMonths(new Date(), 1))}, pak každý měsíc.
            </li>
            <li className="flex gap-2.5">
              <ShieldCheck className="mt-0.5 size-4 shrink-0" />
              Zrušit můžeš kdykoliv v sekci Moje členství.
            </li>
            <li className="flex gap-2.5">
              <Lock className="mt-0.5 size-4 shrink-0" />
              Obsah se ti odemkne ihned po zaplacení.
            </li>
          </ul>

          <div className="mt-auto pt-8">
            {!stripe && (
              <div className="mb-4 flex gap-3 rounded-xl border border-dashed border-[color-mix(in_oklch,var(--warning)_60%,transparent)] bg-[color-mix(in_oklch,var(--warning)_10%,transparent)] px-4 py-3 text-xs">
                <FlaskConical className="mt-0.5 size-4 shrink-0" />
                <p>
                  <strong>Demo režim plateb.</strong> Stripe není nakonfigurovaný, takže se nic neúčtuje —
                  členství se aktivuje rovnou. Pro skutečné platby nastav <code>STRIPE_SECRET_KEY</code>.
                </p>
              </div>
            )}
            <form action={checkoutAction}>
              <input type="hidden" name="tierId" value={tier.id} />
              <SubmitButton
                size="lg"
                className="w-full text-white"
                style={{ background: accent }}
                pendingText={stripe ? "Přesměrovávám na platbu…" : "Aktivuji členství…"}
                disabled={!!sp.full}
              >
                <CreditCard />
                {stripe ? "Pokračovat k platbě" : `Potvrdit a zaplatit ${formatPrice(tier.price)}`}
              </SubmitButton>
            </form>
            <p className="mt-3 text-center text-xs text-muted-fg">
              Přihlášen(a) jako {user.email}
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
