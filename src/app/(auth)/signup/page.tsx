import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/auth-form";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Registrace" };

export default async function SignupPage({ searchParams }: PageProps<"/signup">) {
  const { next, ref } = await searchParams;
  const nextPath = typeof next === "string" ? next : undefined;
  const refCode = typeof ref === "string" ? ref.toUpperCase().slice(0, 20) : undefined;
  if (await getCurrentUser()) redirect(nextPath ?? "/prehled");
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">Vytvoř si účet</h1>
      <p className="mt-2 mb-8 text-muted-fg">
        {refCode
          ? "Kamarád tě pozval — po splnění první výzvy dostanete oba bonus. 🎁"
          : "Registrace je zdarma a zabere 30 vteřin. Pak už jen sbíráš odměny."}
      </p>
      <AuthForm mode="signup" next={nextPath} refCode={refCode} />
    </>
  );
}
