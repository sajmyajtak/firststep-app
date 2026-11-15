import type { Metadata } from "next";
import { DeleteAccountForm, PasswordForm, ProfileForm } from "@/components/forms/settings-forms";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Nastavení" };

export default async function SettingsPage() {
  const user = await requireUser("/settings");
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader title="Nastavení" description="Spravuj svůj profil a účet." />
      <div className="flex flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Profil</CardTitle>
            <CardDescription>Takhle tě uvidí tvůrci a ostatní členové v komentářích.</CardDescription>
          </CardHeader>
          <CardContent>
            <ProfileForm user={user} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Vzhled</CardTitle>
            <CardDescription>Světlý, tmavý, nebo podle systému.</CardDescription>
          </CardHeader>
          <CardContent>
            <ThemeToggle />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Heslo</CardTitle>
          </CardHeader>
          <CardContent>
            <PasswordForm />
          </CardContent>
        </Card>
        <Card className="border-[color-mix(in_oklch,var(--danger)_35%,var(--border))]">
          <CardHeader>
            <CardTitle className="text-danger">Smazání účtu</CardTitle>
          </CardHeader>
          <CardContent>
            <DeleteAccountForm email={user.email} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
