"use client";

import { Lightbulb } from "lucide-react";
import { suggestProgramAction } from "@/actions/referrals";
import { useFormAction } from "@/components/forms/use-form-action";
import { useFormToast } from "@/components/forms/use-form-toast";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";

/** "Navrhni program": a service with a referral bonus that isn't listed yet. */
export function SuggestProgram() {
  const { state, pending, onSubmit } = useFormAction(suggestProgramAction);
  useFormToast(state);
  return (
    <div className="rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-soft)] sm:p-6">
      <p className="flex items-center gap-2 font-bold">
        <Lightbulb className="size-5 text-brand" /> Chybí tu služba s bonusem za doporučení?
      </p>
      <p className="mt-1 text-sm text-muted-fg">Banka, aplikace, e-shop, cokoliv. Napiš nám ji a přidáme ji do katalogu.</p>
      <form onSubmit={onSubmit} key={state?.ts} className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
        <Input name="name" placeholder="Název služby" required />
        <Input name="url" type="url" placeholder="Web (nepovinné)" />
        <Input name="bonus" placeholder="Jaký je bonus? (nepovinné)" />
        <SubmitButton pending={pending} pendingText="Posílám…">
          Navrhnout
        </SubmitButton>
      </form>
      {state?.error && <p className="mt-2 text-xs font-medium text-danger">{state.error}</p>}
    </div>
  );
}
