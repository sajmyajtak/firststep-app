"use client";

import { useFormAction } from "@/components/forms/use-form-action";
import { useState } from "react";
import { saveOfferAction } from "@/actions/admin";
import { useFormToast } from "@/components/forms/use-form-toast";
import { PartnerLogo } from "@/components/offers/partner-logo";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { CATEGORIES } from "@/lib/constants";
import type { Offer, Partner } from "@/lib/db/schema";

function toLocalInput(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function OfferForm({ partners, offer }: { partners: Partner[]; offer?: Offer }) {
  const { state, pending, onSubmit } = useFormAction(saveOfferAction);
  useFormToast(state);
  const fe = state?.fieldErrors;
  const [partnerId, setPartnerId] = useState(offer?.partnerId ?? partners[0]?.id ?? "");
  const [title, setTitle] = useState(offer?.title ?? "");
  const [reward, setReward] = useState(offer ? String(offer.reward / 100) : "0");
  const [serviceBonus, setServiceBonus] = useState(offer ? String(offer.serviceBonus / 100) : "1000");
  const [endsAt, setEndsAt] = useState(offer?.endsAt ? toLocalInput(offer.endsAt) : "");
  const partner = partners.find((p) => p.id === partnerId);

  return (
    <form onSubmit={onSubmit} className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_320px]">
      {offer && <input type="hidden" name="id" value={offer.id} />}
      <input type="hidden" name="endsAt" value={endsAt ? new Date(endsAt).toISOString() : ""} />
      <div className="flex flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Základ</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Partner" error={fe?.partnerId}>
                <Select name="partnerId" value={partnerId} onChange={(e) => setPartnerId(e.target.value)}>
                  {partners.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Kategorie" error={fe?.category}>
                <Select name="category" defaultValue={offer?.category ?? "banks"}>
                  {CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.emoji} {c.label}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <Field label="Název" error={fe?.title} hint="Krátce a konkrétně, např. „Založ si Účet Plus a zaplať kartou“.">
              <Input name="title" value={title} onChange={(e) => setTitle(e.target.value)} required />
            </Field>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-[1fr_200px]">
              <Field label="Adresa (slug)" error={fe?.slug} hint="Nech prázdné pro automatické vytvoření z názvu.">
                <Input name="slug" defaultValue={offer?.slug ?? ""} placeholder="zalozeni-uctu-plus" />
              </Field>
              <Field label="Bonus od nás" error={fe?.reward} hint="0 = jen bonus od služby">
                <div className="relative">
                  <Input name="reward" type="number" min={0} step="1" value={reward} onChange={(e) => setReward(e.target.value)} className="pr-12" required />
                  <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-sm text-muted-fg">Kč</span>
                </div>
              </Field>
            </div>
            <Field label="Krátký popis" error={fe?.summary} hint="Zobrazí se na kartě nabídky (max. 200 znaků).">
              <Input name="summary" defaultValue={offer?.summary} maxLength={200} required />
            </Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Doporučovací program</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-[200px_1fr]">
              <Field label="Bonus od služby" error={fe?.serviceBonus} hint="Kolik nováček dostane od banky/služby">
                <div className="relative">
                  <Input
                    name="serviceBonus"
                    type="number"
                    min={0}
                    step="1"
                    value={serviceBonus}
                    onChange={(e) => setServiceBonus(e.target.value)}
                    className="pr-12"
                  />
                  <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-sm text-muted-fg">Kč</span>
                </div>
              </Field>
              <Field label="Jak bonus od služby vyplácí" error={fe?.serviceBonusNote} hint="Např. „Připíše banka na účet do 30 dnů po 3 platbách kartou.“">
                <Input name="serviceBonusNote" defaultValue={offer?.serviceBonusNote ?? ""} maxLength={120} />
              </Field>
            </div>
            <Field label="Doporučovací kód (nepovinné)" error={fe?.referralCode} hint="Uživatel ho zadá při registraci. Odkaz s doporučením patří do pole Odkaz níže.">
              <Input name="referralCode" defaultValue={offer?.referralCode ?? ""} placeholder="FIRSTSTEP500" className="max-w-72 font-mono" />
            </Field>
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-muted/60 p-4">
              <span>
                <span className="block text-sm font-medium">Kódy od komunity</span>
                <span className="block text-xs text-muted-fg">
                  Uživatelé můžou sdílet vlastní kódy a nováčci je dostanou po řadě. Zapni jen tam, kde to podmínky služby dovolují.
                </span>
              </span>
              <input type="checkbox" name="allowCommunityCodes" defaultChecked={offer?.allowCommunityCodes ?? false} className="size-5 shrink-0 accent-[var(--brand)]" />
            </label>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Obsah</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <Field label="Kroky ke splnění" hint="Každý krok na nový řádek." error={fe?.steps}>
              <Textarea
                name="steps"
                rows={5}
                defaultValue={offer?.steps.join("\n")}
                placeholder={"Klikni na Začít a vyplň online žádost\nOvěř totožnost v aplikaci banky\nZaplať kartou alespoň 3×"}
              />
            </Field>
            <Field label="Popis nabídky" error={fe?.description}>
              <Textarea name="description" rows={4} defaultValue={offer?.description} />
            </Field>
            <Field label="Podmínky odměny" error={fe?.terms} hint="Kdo má nárok, výjimky, lhůty…">
              <Textarea name="terms" rows={4} defaultValue={offer?.terms} />
            </Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Sledování a ověření</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <Field
              label="Odkaz s doporučením"
              error={fe?.url}
              hint="Doporučovací nebo affiliate odkaz. Text {click_id} se nahradí unikátním ID kliknutí, které partner vrátí v postbacku."
            >
              <Input name="url" type="url" defaultValue={offer?.url} placeholder="https://partner.cz/registrace?subid={click_id}" required />
            </Field>
            <div className="grid gap-5 sm:grid-cols-3">
              <Field label="Zabere (minut)" error={fe?.timeMinutes}>
                <Input name="timeMinutes" type="number" min={1} defaultValue={offer?.timeMinutes ?? 10} />
              </Field>
              <Field label="Ověření (dnů)" error={fe?.confirmDays}>
                <Input name="confirmDays" type="number" min={0} defaultValue={offer?.confirmDays ?? 30} />
              </Field>
              <Field label="Náročnost">
                <Select name="difficulty" defaultValue={offer?.difficulty ?? "easy"}>
                  <option value="easy">Snadné</option>
                  <option value="medium">Střední</option>
                  <option value="hard">Náročnější</option>
                </Select>
              </Field>
            </div>
            <Field label="Platí do (nepovinné)" error={fe?.endsAt}>
              <Input type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} className="max-w-64" />
            </Field>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col gap-4 xl:sticky xl:top-24 xl:self-start">
        <Card className="flex flex-col gap-4 p-5">
          {[
            { name: "isActive", label: "Aktivní", desc: "Uživatelé ji uvidí", def: offer?.isActive ?? true },
            { name: "isFeatured", label: "Doporučená", desc: "Zobrazí se na úvodu nahoře", def: offer?.isFeatured ?? false },
            { name: "requiresProof", label: "Vyžadovat snímek", desc: "Uživatel musí nahrát důkaz", def: offer?.requiresProof ?? true },
          ].map((c) => (
            <label key={c.name} className="flex cursor-pointer items-center justify-between gap-3">
              <span>
                <span className="block text-sm font-medium">{c.label}</span>
                <span className="block text-xs text-muted-fg">{c.desc}</span>
              </span>
              <input type="checkbox" name={c.name} defaultChecked={c.def} className="size-5 accent-[var(--brand)]" />
            </label>
          ))}
        </Card>
        {partner && (
          <Card className="p-5">
            <p className="mb-3 text-xs font-semibold tracking-wide text-muted-fg uppercase">Náhled</p>
            <div className="flex items-start gap-3">
              <PartnerLogo partner={partner} />
              <div className="min-w-0">
                <p className="text-xs text-muted-fg">{partner.name}</p>
                <p className="font-semibold">{title || "Název nabídky"}</p>
              </div>
            </div>
            <p className="mt-4 text-2xl font-semibold text-money">
              až {new Intl.NumberFormat("cs-CZ").format((Number(reward) || 0) + (Number(serviceBonus) || 0))} Kč
            </p>
            <p className="mt-1 text-xs text-muted-fg">
              {new Intl.NumberFormat("cs-CZ").format(Number(serviceBonus) || 0)} Kč od {partner.name}
              {Number(reward) > 0 && ` + ${new Intl.NumberFormat("cs-CZ").format(Number(reward))} Kč od nás`}
            </p>
          </Card>
        )}
        <SubmitButton pending={pending} size="lg" pendingText="Ukládám…">
          {offer ? "Uložit nabídku" : "Vytvořit nabídku"}
        </SubmitButton>
        <ButtonLink href="/admin/nabidky" variant="ghost">
          Zrušit
        </ButtonLink>
      </div>
    </form>
  );
}
