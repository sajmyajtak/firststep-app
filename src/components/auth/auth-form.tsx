"use client";

import { AlertCircle } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";
import { loginAction, signupAction } from "@/actions/auth";
import { Field, Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";

export function AuthForm({ mode, next }: { mode: "login" | "signup"; next?: string }) {
  const [state, action] = useActionState(mode === "login" ? loginAction : signupAction, undefined);
  const fe = state?.fieldErrors;

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      {next && <input type="hidden" name="next" value={next} />}
      {state?.error && (
        <div className="flex items-center gap-2 rounded-xl bg-[color-mix(in_oklch,var(--danger)_12%,transparent)] px-3.5 py-3 text-sm font-medium text-danger">
          <AlertCircle className="size-4 shrink-0" />
          {state.error}
        </div>
      )}
      {mode === "signup" && (
        <Field label="Jméno" htmlFor="name" error={fe?.name}>
          <Input id="name" name="name" autoComplete="name" placeholder="Jana Nováková" required aria-invalid={!!fe?.name} />
        </Field>
      )}
      <Field label="E-mail" htmlFor="email" error={fe?.email}>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="jana@email.cz"
          required
          aria-invalid={!!fe?.email}
        />
      </Field>
      <Field
        label="Heslo"
        htmlFor="password"
        error={fe?.password}
        hint={mode === "signup" ? "Aspoň 8 znaků" : undefined}
      >
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          placeholder="••••••••"
          required
          aria-invalid={!!fe?.password}
        />
      </Field>
      <SubmitButton size="lg" className="mt-2 w-full" pendingText={mode === "login" ? "Přihlašuji…" : "Vytvářím účet…"}>
        {mode === "login" ? "Přihlásit se" : "Vytvořit účet"}
      </SubmitButton>
      <p className="text-center text-sm text-muted-fg">
        {mode === "login" ? (
          <>
            Ještě nemáš účet?{" "}
            <Link href={next ? `/signup?next=${encodeURIComponent(next)}` : "/signup"} className="font-medium text-brand hover:underline">
              Zaregistruj se
            </Link>
          </>
        ) : (
          <>
            Už máš účet?{" "}
            <Link href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"} className="font-medium text-brand hover:underline">
              Přihlas se
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
