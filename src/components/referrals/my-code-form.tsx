"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { saveMyCodeAction } from "@/actions/referrals";
import { useFormAction } from "@/components/forms/use-form-action";
import { useFormToast } from "@/components/forms/use-form-toast";
import { Field, Input, Select } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";

/** Add (or update) your own referral code for a program. */
export function MyCodeForm({
  programs,
  offerId,
  compact,
}: {
  programs?: { id: string; title: string }[];
  offerId?: string;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(!compact);
  const { state, pending, onSubmit } = useFormAction(saveMyCodeAction);
  useFormToast(state);

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
        <Plus className="size-4" /> Máš už účet? Přidej svůj kód a vydělávej na doporučeních
      </button>
    );
  }
  return (
    <form onSubmit={onSubmit} key={state?.ts} className="flex flex-col gap-3">
      {offerId ? (
        <input type="hidden" name="offerId" value={offerId} />
      ) : (
        <Field label="Program">
          <Select name="offerId" required defaultValue="">
            <option value="" disabled>
              Vyber službu…
            </option>
            {programs?.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </Select>
        </Field>
      )}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Tvůj doporučovací kód">
          <Input name="code" placeholder="např. JANA500" autoComplete="off" className="font-mono" />
        </Field>
        <Field label="nebo odkaz">
          <Input name="url" type="url" placeholder="https://…" autoComplete="off" />
        </Field>
      </div>
      {state?.error && <p className="text-xs font-medium text-danger">{state.error}</p>}
      <p className="text-xs text-muted-fg">
        Kód sdílej jen u služeb, jejichž podmínky to dovolují. Bonus za doporučení ti posílá přímo služba.
      </p>
      <div>
        <SubmitButton pending={pending} size="sm" pendingText="Ukládám…">
          Uložit kód
        </SubmitButton>
      </div>
    </form>
  );
}
