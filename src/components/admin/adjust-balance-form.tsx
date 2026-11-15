"use client";

import { useFormAction } from "@/components/forms/use-form-action";
import { useState } from "react";
import { adjustBalanceAction } from "@/actions/admin";
import { useFormToast } from "@/components/forms/use-form-toast";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";

export function AdjustBalanceForm({ userId }: { userId: string }) {
  const [open, setOpen] = useState(false);
  const { state, pending, onSubmit } = useFormAction(adjustBalanceAction);
  useFormToast(state);
  if (!open) {
    return (
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
        Upravit zůstatek
      </Button>
    );
  }
  return (
    <form onSubmit={onSubmit} key={state?.ts} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="userId" value={userId} />
      <input
        name="amount"
        type="number"
        step="1"
        placeholder="±Kč"
        className="h-8 w-24 rounded-lg border border-border bg-card px-2 text-sm"
        required
      />
      <input name="description" placeholder="Důvod" className="h-8 w-40 rounded-lg border border-border bg-card px-2 text-sm" required />
      <SubmitButton pending={pending} size="sm">Uložit</SubmitButton>
      <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
        Zrušit
      </Button>
      {(state?.fieldErrors?.amount || state?.fieldErrors?.description) && (
        <p className="w-full text-xs text-danger">{(state.fieldErrors.amount ?? state.fieldErrors.description)![0]}</p>
      )}
    </form>
  );
}
