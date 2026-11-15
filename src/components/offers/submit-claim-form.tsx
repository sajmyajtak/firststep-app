"use client";

import { useFormAction } from "@/components/forms/use-form-action";
import { AlertCircle, CheckCircle2 } from "lucide-react";

import { submitClaimAction } from "@/actions/offers";
import { ImageUpload } from "@/components/common/image-upload";
import { Field, Textarea } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";

export function SubmitClaimForm({ offerId, requiresProof }: { offerId: string; requiresProof: boolean }) {
  const { state, pending, onSubmit } = useFormAction(submitClaimAction);
  const fe = state?.fieldErrors;

  if (state?.success) {
    return (
      <div className="flex gap-3 rounded-2xl bg-brand-soft p-4 text-sm">
        <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-brand" />
        <p>{state.success}</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <input type="hidden" name="offerId" value={offerId} />
      {state?.error && (
        <p className="flex items-center gap-2 rounded-xl bg-[color-mix(in_oklch,var(--danger)_12%,transparent)] px-3 py-2.5 text-sm font-medium text-danger">
          <AlertCircle className="size-4 shrink-0" /> {state.error}
        </p>
      )}
      {requiresProof && (
        <Field
          label="Snímek obrazovky jako důkaz"
          hint="Např. potvrzení o založení účtu nebo první platbě. Citlivé údaje klidně začerni."
          error={fe?.proofUrl}
        >
          <ImageUpload name="proofUrl" shape="wide" label="Nahrát snímek" />
        </Field>
      )}
      <Field label="Poznámka (nepovinné)" error={fe?.note}>
        <Textarea name="note" rows={2} maxLength={1000} placeholder="Např. datum založení, e-mail použitý u partnera…" className="min-h-0" />
      </Field>
      <SubmitButton pending={pending} size="lg" pendingText="Odesílám…">
        Mám splněno — poslat ke kontrole
      </SubmitButton>
    </form>
  );
}
