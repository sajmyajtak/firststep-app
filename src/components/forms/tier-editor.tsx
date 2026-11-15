"use client";

import { Check } from "lucide-react";
import { useActionState, useState } from "react";
import { saveTierAction } from "@/actions/studio";
import { ImageUpload } from "@/components/common/image-upload";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { useFormToast } from "./use-form-toast";

export function TierEditor({
  accent,
  tier,
}: {
  accent: string;
  tier?: {
    id: string;
    name: string;
    price: number;
    description: string;
    benefits: string[];
    maxMembers: number | null;
    imageUrl: string | null;
  };
}) {
  const [state, action] = useActionState(saveTierAction, undefined);
  useFormToast(state);
  const fe = state?.fieldErrors;
  const [name, setName] = useState(tier?.name ?? "");
  const [price, setPrice] = useState(tier ? String(tier.price / 100) : "149");
  const [description, setDescription] = useState(tier?.description ?? "");
  const [benefits, setBenefits] = useState(tier?.benefits.join("\n") ?? "");
  const list = benefits
    .split("\n")
    .map((b) => b.replace(/^[-•*]\s*/, "").trim())
    .filter(Boolean);
  const priceNum = Number(price) || 0;

  return (
    <form action={action} className="grid gap-6 lg:grid-cols-[1fr_340px]">
      {tier && <input type="hidden" name="id" value={tier.id} />}
      <Card className="flex flex-col gap-5 p-5 sm:p-7">
        <div className="grid gap-5 sm:grid-cols-[1fr_180px]">
          <Field label="Název úrovně" htmlFor="name" error={fe?.name}>
            <Input id="name" name="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="např. Fanoušek" required />
          </Field>
          <Field label="Cena za měsíc" htmlFor="price" error={fe?.price}>
            <div className="relative">
              <Input
                id="price"
                name="price"
                type="number"
                inputMode="numeric"
                min={20}
                max={50000}
                step={1}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="pr-12"
                required
              />
              <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-sm text-muted-fg">Kč</span>
            </div>
          </Field>
        </div>
        <Field label="Popis" htmlFor="description" error={fe?.description}>
          <Textarea
            id="description"
            name="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="Pro koho je tahle úroveň a proč se k ní přidat?"
          />
        </Field>
        <Field label="Benefity" htmlFor="benefits" hint="Každý benefit na nový řádek." error={fe?.benefits}>
          <Textarea
            id="benefits"
            name="benefits"
            value={benefits}
            onChange={(e) => setBenefits(e.target.value)}
            rows={5}
            placeholder={"Přístup ke všem příspěvkům\nZákulisní videa\nJméno v titulcích"}
          />
        </Field>
        <Field
          label="Limit členů"
          htmlFor="maxMembers"
          hint="Nech prázdné pro neomezený počet. Limit vytváří exkluzivitu."
          error={fe?.maxMembers}
        >
          <Input id="maxMembers" name="maxMembers" type="number" min={1} defaultValue={tier?.maxMembers ?? ""} className="max-w-40" />
        </Field>
        <Field label="Obrázek úrovně (volitelné)">
          <ImageUpload name="imageUrl" defaultValue={tier?.imageUrl} />
        </Field>
      </Card>

      <div className="flex flex-col gap-4">
        <p className="text-xs font-semibold tracking-wide text-muted-fg uppercase">Náhled</p>
        <Card className="p-6">
          <h3 className="text-lg font-semibold tracking-tight">{name || "Název úrovně"}</h3>
          <p className="mt-2 flex items-baseline gap-1">
            <span className="text-3xl font-semibold tracking-tight">
              {new Intl.NumberFormat("cs-CZ", { style: "currency", currency: "CZK", maximumFractionDigits: 0 }).format(priceNum)}
            </span>
            <span className="text-sm text-muted-fg">/ měsíc</span>
          </p>
          {description && <p className="mt-3 text-sm text-muted-fg">{description}</p>}
          <div className="mt-5 flex h-10 items-center justify-center rounded-full text-sm font-medium text-white" style={{ background: accent }}>
            Připojit se
          </div>
          {list.length > 0 && (
            <ul className="mt-5 space-y-2.5 border-t border-border pt-5 text-sm">
              {list.map((b, i) => (
                <li key={i} className="flex gap-2.5">
                  <Check className="mt-0.5 size-4 shrink-0" style={{ color: accent }} />
                  {b}
                </li>
              ))}
            </ul>
          )}
        </Card>
        <SubmitButton size="lg" pendingText="Ukládám…">
          {tier ? "Uložit úroveň" : "Vytvořit úroveň"}
        </SubmitButton>
        <ButtonLink href="/studio/tiers" variant="ghost">
          Zrušit
        </ButtonLink>
      </div>
    </form>
  );
}
