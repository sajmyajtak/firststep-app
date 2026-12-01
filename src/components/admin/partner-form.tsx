"use client";

import { useFormAction } from "@/components/forms/use-form-action";
import { useState } from "react";
import { savePartnerAction } from "@/actions/admin";
import { ImageUpload } from "@/components/common/image-upload";
import { useFormToast } from "@/components/forms/use-form-toast";
import { PartnerLogo } from "@/components/offers/partner-logo";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import type { Partner } from "@/lib/db/schema";

export function PartnerForm({ partner, onDone }: { partner?: Partner; onDone?: () => void }) {
  const { state, pending, onSubmit } = useFormAction(savePartnerAction);
  useFormToast(state);
  const fe = state?.fieldErrors;
  const [name, setName] = useState(partner?.name ?? "");
  const [color, setColor] = useState(partner?.color ?? "#10b981");

  return (
    <form onSubmit={onSubmit} key={partner ? undefined : state?.ts} className="flex flex-col gap-4">
      {partner && <input type="hidden" name="id" value={partner.id} />}
      <div className="flex items-center gap-4">
        <PartnerLogo partner={{ name: name || "?", color, logoUrl: partner?.logoUrl ?? null }} size="lg" />
        <div className="grid grid-cols-1 flex-1 gap-4 sm:grid-cols-[1fr_120px]">
          <Field label="Název" error={fe?.name}>
            <Input name="name" value={name} onChange={(e) => setName(e.target.value)} required />
          </Field>
          <Field label="Barva" error={fe?.color}>
            <div className="flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-2">
              <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="size-7 cursor-pointer rounded" />
              <input name="color" value={color} onChange={(e) => setColor(e.target.value)} className="w-full bg-transparent font-mono text-xs focus:outline-none" />
            </div>
          </Field>
        </div>
      </div>
      <Field label="Web" error={fe?.website}>
        <Input name="website" type="url" defaultValue={partner?.website ?? ""} placeholder="https://" />
      </Field>
      <Field label="Logo (nepovinné)">
        <ImageUpload name="logoUrl" defaultValue={partner?.logoUrl} shape="square" label="Nahrát logo" />
      </Field>
      <Field label="Popis" error={fe?.description}>
        <Textarea name="description" rows={2} defaultValue={partner?.description} className="min-h-0" />
      </Field>
      <div className="flex justify-end gap-2">
        {onDone && (
          <Button variant="ghost" onClick={onDone}>
            Zavřít
          </Button>
        )}
        <SubmitButton pending={pending} pendingText="Ukládám…">{partner ? "Uložit" : "Přidat partnera"}</SubmitButton>
      </div>
    </form>
  );
}

export function PartnerEditToggle({ partner }: { partner: Partner }) {
  const [open, setOpen] = useState(false);
  return open ? (
    <div className="w-full border-t border-border pt-4">
      <PartnerForm partner={partner} onDone={() => setOpen(false)} />
    </div>
  ) : (
    <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
      Upravit
    </Button>
  );
}
