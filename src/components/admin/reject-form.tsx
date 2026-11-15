"use client";

import { useFormAction } from "@/components/forms/use-form-action";
import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { rejectClaimAction, rejectPayoutAction } from "@/actions/admin";
import { useFormToast } from "@/components/forms/use-form-toast";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";

const PRESETS = {
  claim: [
    "Partner registraci nepotvrdil.",
    "Na snímku chybí potvrzení splnění podmínek.",
    "U partnera jsi už byl(a) zákazníkem.",
  ],
  payout: ["Číslo účtu je neplatné nebo nepatří tobě.", "Podezření na zneužití — ozvi se nám prosím."],
};

export function RejectForm({ kind, id }: { kind: "claim" | "payout"; id: string }) {
  const [open, setOpen] = useState(false);
  const { state, pending, onSubmit } = useFormAction(kind === "claim" ? rejectClaimAction : rejectPayoutAction);
  const [reason, setReason] = useState("");
  useFormToast(state);
  useEffect(() => {
    if (state?.success) setOpen(false);
  }, [state]);

  if (!open) {
    return (
      <Button variant="danger-ghost" size="sm" onClick={() => setOpen(true)}>
        <X /> Zamítnout
      </Button>
    );
  }
  return (
    <form onSubmit={onSubmit} className="flex w-full flex-col gap-2 rounded-2xl border border-border bg-bg p-3">
      <input type="hidden" name={kind === "claim" ? "claimId" : "payoutId"} value={id} />
      <div className="flex flex-wrap gap-1.5">
        {PRESETS[kind].map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setReason(p)}
            className="rounded-full border border-border px-2.5 py-1 text-xs hover:bg-muted"
          >
            {p}
          </button>
        ))}
      </div>
      <textarea
        name="reason"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        rows={2}
        placeholder="Důvod, který uvidí uživatel"
        className="rounded-xl border border-border bg-card px-3 py-2 text-sm focus:border-brand focus:outline-none"
      />
      {state?.fieldErrors?.reason && <p className="text-xs text-danger">{state.fieldErrors.reason[0]}</p>}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
          Zpět
        </Button>
        <SubmitButton pending={pending} variant="danger" size="sm" pendingText="Zamítám…">
          Zamítnout
        </SubmitButton>
      </div>
    </form>
  );
}
