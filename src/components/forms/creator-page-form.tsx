"use client";

import { ExternalLink, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useActionState, useState } from "react";
import { updateCreatorPageAction } from "@/actions/studio";
import { ImageUpload } from "@/components/common/image-upload";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { CATEGORIES } from "@/lib/constants";
import type { Creator } from "@/lib/db/schema";
import { ColorPicker } from "./color-picker";
import { useFormToast } from "./use-form-toast";

export function CreatorPageForm({ creator }: { creator: Creator }) {
  const [state, action] = useActionState(updateCreatorPageAction, undefined);
  useFormToast(state);
  const fe = state?.fieldErrors;
  const [slug, setSlug] = useState(creator.slug);
  const [links, setLinks] = useState(
    creator.links.length ? creator.links : [{ label: "", url: "" }],
  );

  return (
    <form action={action} className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Vzhled</CardTitle>
          <CardDescription>Úvodní obrázek, profilová fotka a barva tvé stránky.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <Field label="Úvodní obrázek" hint="Doporučený poměr 3 : 1, např. 1800 × 600 px.">
            <ImageUpload name="coverUrl" defaultValue={creator.coverUrl} shape="wide" label="Nahrát obrázek" />
          </Field>
          <Field label="Profilová fotka">
            <ImageUpload name="avatarUrl" defaultValue={creator.avatarUrl} shape="circle" label="Nahrát fotku" />
          </Field>
          <Field label="Barva stránky" hint="Použije se pro tlačítka a zvýraznění.">
            <ColorPicker name="accentColor" defaultValue={creator.accentColor} />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Základní informace</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Jméno stránky" htmlFor="name" error={fe?.name}>
              <Input id="name" name="name" defaultValue={creator.name} required />
            </Field>
            <Field label="Kategorie" htmlFor="category" error={fe?.category}>
              <Select id="category" name="category" defaultValue={creator.category}>
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.emoji} {c.label}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <Field label="Adresa stránky" htmlFor="slug" error={fe?.slug}>
            <div className="flex items-center rounded-xl border border-border bg-card focus-within:border-brand">
              <span className="pl-3.5 text-sm text-muted-fg">firststep.cz/</span>
              <input
                id="slug"
                name="slug"
                value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                className="h-11 flex-1 bg-transparent pr-3.5 text-sm focus:outline-none"
                required
              />
            </div>
          </Field>
          <Field label="Co tvoříš" htmlFor="headline" hint="Jedna věta pod tvým jménem." error={fe?.headline}>
            <Input id="headline" name="headline" defaultValue={creator.headline} maxLength={90} required />
          </Field>
          <Field label="O mně" htmlFor="about" hint="Představ se a vysvětli, co členové podporou získají." error={fe?.about}>
            <Textarea id="about" name="about" defaultValue={creator.about} rows={8} maxLength={5000} />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Odkazy</CardTitle>
          <CardDescription>Instagram, YouTube, web… (max. 6)</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {links.map((l, i) => (
            <div key={i} className="flex gap-2">
              <Input name="linkLabel" defaultValue={l.label} placeholder="Název" className="max-w-36" />
              <Input name="linkUrl" defaultValue={l.url} placeholder="https://…" />
              <button
                type="button"
                onClick={() => setLinks((ls) => ls.filter((_, j) => j !== i))}
                className="grid size-11 shrink-0 place-items-center rounded-xl text-muted-fg hover:bg-muted hover:text-danger"
                aria-label="Odebrat odkaz"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          ))}
          {fe?.links && <p className="text-xs text-danger">{fe.links[0]}</p>}
          {links.length < 6 && (
            <button
              type="button"
              onClick={() => setLinks((ls) => [...ls, { label: "", url: "" }])}
              className="inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium text-brand hover:bg-brand-soft"
            >
              <Plus className="size-4" /> Přidat odkaz
            </button>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex items-center justify-between gap-4">
          <div>
            <p className="font-medium">Stránka je veřejná</p>
            <p className="text-sm text-muted-fg">Vypnutím ji skryješ z objevování i pro návštěvníky.</p>
          </div>
          <input type="checkbox" name="isPublished" defaultChecked={creator.isPublished} className="size-5 accent-[var(--brand)]" />
        </CardContent>
      </Card>

      <div className="sticky bottom-20 z-10 flex items-center justify-between gap-3 rounded-2xl border border-border bg-card/90 p-3 pl-5 shadow-[var(--shadow-lift)] backdrop-blur md:bottom-4">
        <Link href={`/${creator.slug}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-fg hover:text-fg">
          Zobrazit stránku <ExternalLink className="size-3.5" />
        </Link>
        <SubmitButton pendingText="Ukládám…">Uložit změny</SubmitButton>
      </div>
    </form>
  );
}
