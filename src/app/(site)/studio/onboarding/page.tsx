import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OnboardingForm } from "@/components/forms/onboarding-form";
import { getCurrentCreator, requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Založit stránku tvůrce" };

export default async function OnboardingPage() {
  const user = await requireUser("/studio/onboarding");
  if (await getCurrentCreator()) redirect("/studio");
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-10 max-w-2xl">
        <p className="text-sm font-semibold text-brand">Zabere to jen 2 minuty</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-balance sm:text-5xl">
          Založ si stránku a začni vydělávat na své tvorbě
        </h1>
        <p className="mt-3 text-muted-fg">Všechno půjde později změnit. Teď stačí základ.</p>
      </div>
      <OnboardingForm defaultName={user.name} avatarUrl={user.avatarUrl} />
    </div>
  );
}
