"use client";

import { useFormAction } from "@/components/forms/use-form-action";
import { AlertCircle } from "lucide-react";
import { useState } from "react";
import { requestPayoutAction } from "@/actions/wallet";
import { useFormToast } from "@/components/forms/use-form-toast";
import { Field, Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";

export function PayoutForm({
  balance,
  minPayout,
  defaultAccount,
  defaultName,
  hasOpenPayout,
}: {
  balance: number;
  minPayout: number;
  defaultAccount: string | null;
  defaultName: string | null;
  hasOpenPayout: boolean;
}) {
  const { state, pending, onSubmit } = useFormAction(requestPayoutAction);
  useFormToast(state);
  const fe = state?.fieldErrors;
  const max = Math.floor(balance / 100);
  const [amount, setAmount] = useState(String(max));
  const enough = balance >= minPayout;
  const fmt = (m: number) =>
    new Intl.NumberFormat("cs-CZ", { style: "currency", currency: "CZK", maximumFractionDigits: 0 }).format(m / 100);

  if (hasOpenPayout) {
    return (
      <p className="rounded-2xl bg-muted p-4 text-sm text-muted-fg">
        Tvůj výběr právě zpracováváme. Další můžeš zadat, jakmile ho vyřídíme (obvykle do 2 pracovních dnů).
      </p>
    );
  }

  if (!enough) {
    const missing = minPayout - balance;
    return (
      <div className="rounded-2xl bg-muted p-4 text-sm">
        <p className="font-medium">Výběr je možný od {fmt(minPayout)}.</p>
        <p className="mt-1 text-muted-fg">Chybí ti ještě {fmt(missing)}. Splň další výzvu a budeš tam!</p>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-bg">
          <div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(100, (balance / minPayout) * 100)}%` }} />
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" key={state?.ts}>
      {state?.error && (
        <p className="flex items-center gap-2 rounded-xl bg-[color-mix(in_oklch,var(--danger)_12%,transparent)] px-3 py-2.5 text-sm font-medium text-danger">
          <AlertCircle className="size-4 shrink-0" /> {state.error}
        </p>
      )}
      <Field label="Částka" error={fe?.amount} hint={`Maximálně ${fmt(balance - (balance % 100))}`}>
        <div className="relative">
          <Input
            name="amount"
            type="number"
            inputMode="numeric"
            min={minPayout / 100}
            max={max}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="pr-12 text-lg font-semibold"
            required
          />
          <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-sm text-muted-fg">Kč</span>
        </div>
      </Field>
      <Field label="Číslo účtu nebo IBAN" error={fe?.account}>
        <Input name="account" defaultValue={defaultAccount ?? ""} placeholder="např. 2000145399/0800" autoComplete="off" required />
      </Field>
      <Field label="Jméno majitele účtu" error={fe?.name}>
        <Input name="name" defaultValue={defaultName ?? ""} placeholder="Jan Novák" autoComplete="name" required />
      </Field>
      <label className="flex items-center gap-2 text-sm text-muted-fg">
        <input type="checkbox" name="remember" defaultChecked className="size-4 accent-[var(--brand)]" />
        Zapamatovat účet pro příští výběry
      </label>
      <SubmitButton pending={pending} size="lg" pendingText="Odesílám…">
        Vybrat {fmt((Number(amount) || 0) * 100)}
      </SubmitButton>
    </form>
  );
}
