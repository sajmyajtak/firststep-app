import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/auth-form";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Registrace" };

export default async function SignupPage({ searchParams }: PageProps<"/signup">) {
  const { next } = await searchParams;
  const nextPath = typeof next === "string" ? next : undefined;
  if (await getCurrentUser()) redirect(nextPath ?? "/feed");
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">Vytvoř si účet</h1>
      <p className="mt-2 mb-8 text-muted-fg">
        Podporuj tvůrce, které máš rád(a) — nebo si založ vlastní stránku. Registrace je zdarma.
      </p>
      <AuthForm mode="signup" next={nextPath} />
    </>
  );
}
