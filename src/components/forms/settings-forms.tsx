"use client";

import { useFormAction } from "@/components/forms/use-form-action";

import { changePasswordAction, deleteAccountAction, updateProfileAction } from "@/actions/settings";
import { ImageUpload } from "@/components/common/image-upload";
import { Field, Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { useFormToast } from "./use-form-toast";

export function ProfileForm({
  user,
}: {
  user: { name: string; avatarUrl: string | null; email: string; payoutAccount: string | null; payoutName: string | null };
}) {
  const { state, pending, onSubmit } = useFormAction(updateProfileAction);
  useFormToast(state);
  const fe = state?.fieldErrors;
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5">
      <Field label="Profilová fotka">
        <ImageUpload name="avatarUrl" defaultValue={user.avatarUrl} shape="circle" label="Nahrát fotku" />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Jméno" htmlFor="name" error={fe?.name}>
          <Input id="name" name="name" defaultValue={user.name} required />
        </Field>
        <Field label="E-mail" hint="E-mail zatím nelze změnit.">
          <Input value={user.email} disabled readOnly />
        </Field>
      </div>
      <div className="rounded-2xl border border-border p-4">
        <p className="text-sm font-semibold">Účet pro výplaty</p>
        <p className="mb-4 text-xs text-muted-fg">Předvyplní se při výběru z peněženky.</p>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Číslo účtu nebo IBAN" htmlFor="payoutAccount" error={fe?.payoutAccount}>
            <Input id="payoutAccount" name="payoutAccount" defaultValue={user.payoutAccount ?? ""} placeholder="např. 2000145399/0800" />
          </Field>
          <Field label="Majitel účtu" htmlFor="payoutName" error={fe?.payoutName}>
            <Input id="payoutName" name="payoutName" defaultValue={user.payoutName ?? ""} placeholder={user.name} />
          </Field>
        </div>
      </div>
      <div>
        <SubmitButton pending={pending} pendingText="Ukládám…">Uložit</SubmitButton>
      </div>
    </form>
  );
}

export function PasswordForm() {
  const { state, pending, onSubmit } = useFormAction(changePasswordAction);
  useFormToast(state);
  const fe = state?.fieldErrors;
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5" key={state?.ts}>
      <Field label="Současné heslo" htmlFor="current" error={fe?.current}>
        <Input id="current" name="current" type="password" autoComplete="current-password" required />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Nové heslo" htmlFor="next" error={fe?.next}>
          <Input id="next" name="next" type="password" autoComplete="new-password" required />
        </Field>
        <Field label="Nové heslo znovu" htmlFor="confirm" error={fe?.confirm}>
          <Input id="confirm" name="confirm" type="password" autoComplete="new-password" required />
        </Field>
      </div>
      <div>
        <SubmitButton pending={pending} variant="outline" pendingText="Měním…">
          Změnit heslo
        </SubmitButton>
      </div>
    </form>
  );
}

export function DeleteAccountForm({ email }: { email: string }) {
  const { state, pending, onSubmit } = useFormAction(deleteAccountAction);
  useFormToast(state);
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <p className="text-sm text-muted-fg">
        Smaže účet, historii výzev i peněženku. Tuto akci nelze vrátit. Pro potvrzení napiš{" "}
        <strong className="text-fg">{email}</strong>.
      </p>
      <Field error={state?.fieldErrors?.confirm}>
        <Input name="confirm" placeholder={email} autoComplete="off" />
      </Field>
      <div>
        <SubmitButton pending={pending} variant="danger" pendingText="Mažu…">
          Trvale smazat účet
        </SubmitButton>
      </div>
    </form>
  );
}
