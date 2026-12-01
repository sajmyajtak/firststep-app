"use client";

import { Wallet, X } from "lucide-react";
import { useState } from "react";
import { activateWalletAction } from "@/actions/wallet";
import { useFormAction } from "@/components/forms/use-form-action";
import { useFormToast } from "@/components/forms/use-form-toast";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";

export function ActivateWalletCard({ bonus, defaultName }: { bonus: number; defaultName: string }) {
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const { state, pending, onSubmit } = useFormAction(activateWalletAction);
  useFormToast(state);
  const fe = state?.fieldErrors;
  const czk = new Intl.NumberFormat("cs-CZ", { style: "currency", currency: "CZK", maximumFractionDigits: 0 }).format(bonus / 100);
  if (hidden || state?.success) return null;

  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-soft via-card to-card p-5 shadow-[var(--shadow-soft)] ring-1 ring-border sm:p-6">
      <button
        type="button"
        onClick={() => setHidden(true)}
        aria-label="Skrýt"
        className="absolute top-4 right-4 grid size-8 place-items-center rounded-full text-muted-fg hover:bg-muted"
      >
        <X className="size-4" />
      </button>
      <div className="flex items-start gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-night text-action">
          <Wallet className="size-6" />
        </span>
        <div className="flex-1 pr-8">
          <p className="text-lg font-bold tracking-tight">Aktivuj si peněženku</p>
          {bonus > 0 && (
            <span className="mt-1 inline-flex rounded-full bg-action px-2.5 py-0.5 text-xs font-bold text-action-fg">+{czk} odměna</span>
          )}
          <p className="mt-2 text-sm text-muted-fg">
            Zadej účet, kam ti budu posílat výplaty. {bonus > 0 ? "Bonus za aktivaci ti pošlu hned do peněženky." : ""}
          </p>
        </div>
      </div>
      {open ? (
        <form onSubmit={onSubmit} className="mt-5 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-start">
          <Field error={fe?.account}>
            <Input name="account" placeholder="Číslo účtu, např. 2000145399/0800" required autoComplete="off" />
          </Field>
          <Field error={fe?.name}>
            <Input name="name" defaultValue={defaultName} placeholder="Jméno majitele" required />
          </Field>
          <SubmitButton pending={pending} pendingText="Aktivuji…">
            Aktivovat
          </SubmitButton>
        </form>
      ) : (
        <Button onClick={() => setOpen(true)} className="mt-5">
          Aktivovat peněženku
        </Button>
      )}
    </div>
  );
}
