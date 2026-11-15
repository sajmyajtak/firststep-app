import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/auth-form";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Přihlášení" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  const nextPath = typeof next === "string" ? next : undefined;
  if (await getCurrentUser()) redirect(nextPath ?? "/prehled");
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">Vítej zpátky</h1>
      <p className="mt-2 mb-8 text-muted-fg">Přihlas se a zkontroluj, jak jsou na tom tvoje odměny.</p>
      <AuthForm mode="login" next={nextPath} />
      <div className="mt-8 rounded-2xl border border-dashed border-border p-4 text-xs text-muted-fg">
        <p className="mb-1 font-semibold text-fg">Demo účty</p>
        <p>Uživatel: <code className="font-mono">demo@firststep.cz</code> / <code className="font-mono">heslo1234</code></p>
        <p>Administrátor: <code className="font-mono">admin@firststep.cz</code> / <code className="font-mono">heslo1234</code></p>
      </div>
    </>
  );
}
