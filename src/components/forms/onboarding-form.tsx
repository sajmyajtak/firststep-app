"use client";

import { ArrowRight } from "lucide-react";
import { useActionState, useState } from "react";
import { createCreatorAction } from "@/actions/studio";
import { Cover } from "@/components/content/cover";
import { Avatar } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { CATEGORIES } from "@/lib/constants";
import { cn, slugify } from "@/lib/utils";
import { ColorPicker } from "./color-picker";

export function OnboardingForm({ defaultName, avatarUrl }: { defaultName: string; avatarUrl: string | null }) {
  const [state, action] = useActionState(createCreatorAction, undefined);
  const fe = state?.fieldErrors;
  const [name, setName] = useState(defaultName);
  const [slug, setSlug] = useState(slugify(defaultName));
  const [slugTouched, setSlugTouched] = useState(false);
  const [headline, setHeadline] = useState("");
  const [category, setCategory] = useState("");
  const [accent, setAccent] = useState("#7c5cff");

  return (
    <form action={action} className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <div className="flex flex-col gap-6">
        <Field label="Jak se tvá stránka bude jmenovat?" htmlFor="name" error={fe?.name}>
          <Input
            id="name"
            name="name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (!slugTouched) setSlug(slugify(e.target.value));
            }}
            placeholder="Tvoje jméno nebo název projektu"
            required
          />
        </Field>
        <Field label="Adresa stránky" htmlFor="slug" error={fe?.slug} hint="Tuhle adresu budeš sdílet s fanoušky.">
          <div className="flex items-center rounded-xl border border-border bg-card focus-within:border-brand focus-within:ring-4 focus-within:ring-[color-mix(in_oklch,var(--brand)_18%,transparent)]">
            <span className="pl-3.5 text-sm text-muted-fg">firststep.cz/</span>
            <input
              id="slug"
              name="slug"
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""));
              }}
              className="h-11 flex-1 bg-transparent pr-3.5 text-sm focus:outline-none"
              required
            />
          </div>
        </Field>
        <Field label="Co tvoříš?" htmlFor="headline" error={fe?.headline} hint="Např. „Kreslím komiksy o životě v Praze“">
          <Input
            id="headline"
            name="headline"
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            maxLength={90}
            placeholder="Jedna věta o tvé tvorbě"
            required
          />
        </Field>
        <Field label="Kategorie" error={fe?.category}>
          <input type="hidden" name="category" value={category} />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                aria-pressed={category === c.id}
                className={cn(
                  "flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors",
                  category === c.id ? "border-brand bg-brand-soft/60 font-medium" : "border-border hover:bg-muted",
                )}
              >
                <span className="text-base">{c.emoji}</span>
                <span className="truncate">{c.label}</span>
              </button>
            ))}
          </div>
        </Field>
        <Field label="Barva stránky">
          <ColorPicker name="accentColor" defaultValue={accent} onChange={setAccent} />
        </Field>
        <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-border bg-card p-4">
          <input type="checkbox" name="starterTiers" defaultChecked className="mt-0.5 size-5 accent-[var(--brand)]" />
          <span>
            <span className="block text-sm font-medium">Vytvořit doporučené členské úrovně</span>
            <span className="block text-xs text-muted-fg">
              Podporovatel (99 Kč), Fanoušek (249 Kč) a Mecenáš (599 Kč). Kdykoliv je upravíš.
            </span>
          </span>
        </label>
        <div>
          <SubmitButton size="lg" pendingText="Zakládám stránku…">
            Založit stránku <ArrowRight />
          </SubmitButton>
        </div>
      </div>

      <div className="lg:sticky lg:top-24 lg:self-start">
        <p className="mb-3 text-xs font-semibold tracking-wide text-muted-fg uppercase">Náhled</p>
        <Card className="overflow-hidden">
          <Cover accent={accent} className="h-28" />
          <div className="px-5 pb-6">
            <Avatar src={avatarUrl} name={name || "?"} size="xl" ring className="-mt-12" />
            <h3 className="mt-3 text-xl font-semibold tracking-tight">{name || "Název stránky"}</h3>
            <p className="mt-1 text-sm text-muted-fg">{headline || "Co tvoříš…"}</p>
            <p className="mt-3 truncate text-xs text-muted-fg">firststep.cz/{slug || "adresa"}</p>
            <div className="mt-5 flex h-10 items-center justify-center rounded-full text-sm font-medium text-white" style={{ background: accent }}>
              Stát se členem
            </div>
          </div>
        </Card>
      </div>
    </form>
  );
}
