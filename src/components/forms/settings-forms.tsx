"use client";

import { useActionState } from "react";
import { changePasswordAction, deleteAccountAction, updateProfileAction } from "@/actions/settings";
import { ImageUpload } from "@/components/common/image-upload";
import { Field, Input, Textarea } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { useFormToast } from "./use-form-toast";

export function ProfileForm({ user }: { user: { name: string; bio: string | null; avatarUrl: string | null; email: string } }) {
  const [state, action] = useActionState(updateProfileAction, undefined);
  useFormToast(state);
  const fe = state?.fieldErrors;
  return (
    <form action={action} className="flex flex-col gap-5">
      <Field label="Profilová fotka">
        <ImageUpload name="avatarUrl" defaultValue={user.avatarUrl} shape="circle" label="Nahrát fotku" />
      </Field>
      <Field label="Jméno" htmlFor="name" error={fe?.name}>
        <Input id="name" name="name" defaultValue={user.name} required />
      </Field>
      <Field label="E-mail" hint="E-mail zatím nelze změnit.">
        <Input value={user.email} disabled readOnly />
      </Field>
      <Field label="O mně" htmlFor="bio" error={fe?.bio} hint="Krátký popis, max. 300 znaků.">
        <Textarea id="bio" name="bio" defaultValue={user.bio ?? ""} maxLength={300} rows={3} />
      </Field>
      <div>
        <SubmitButton pendingText="Ukládám…">Uložit profil</SubmitButton>
      </div>
    </form>
  );
}

export function PasswordForm() {
  const [state, action] = useActionState(changePasswordAction, undefined);
  useFormToast(state);
  const fe = state?.fieldErrors;
  return (
    <form action={action} className="flex flex-col gap-5" key={state?.ts}>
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
        <SubmitButton variant="outline" pendingText="Měním…">
          Změnit heslo
        </SubmitButton>
      </div>
    </form>
  );
}

export function DeleteAccountForm({ email }: { email: string }) {
  const [state, action] = useActionState(deleteAccountAction, undefined);
  return (
    <form action={action} className="flex flex-col gap-4">
      <p className="text-sm text-muted-fg">
        Smaže tvůj účet, stránku tvůrce, příspěvky a členství. Tuto akci nelze vrátit. Pro potvrzení napiš{" "}
        <strong className="text-fg">{email}</strong>.
      </p>
      <Field error={state?.fieldErrors?.confirm}>
        <Input name="confirm" placeholder={email} autoComplete="off" />
      </Field>
      <div>
        <SubmitButton variant="danger" pendingText="Mažu…">
          Trvale smazat účet
        </SubmitButton>
      </div>
    </form>
  );
}
