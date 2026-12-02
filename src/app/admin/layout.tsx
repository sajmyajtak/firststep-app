import { eq } from "drizzle-orm";
import { Shield } from "lucide-react";
import { AdminNav } from "@/components/admin/admin-nav";
import { SiteHeader } from "@/components/layout/site-header";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { claims, payouts, programSuggestions } from "@/lib/db/schema";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await requireAdmin();
  const [pendingClaims, pendingPayouts, newSuggestions] = await Promise.all([
    db.$count(claims, eq(claims.status, "submitted")),
    db.$count(payouts, eq(payouts.status, "requested")),
    db.$count(programSuggestions, eq(programSuggestions.status, "new")),
  ]);
  return (
    <>
      <SiteHeader />
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 pb-28 sm:px-6 md:pb-12 lg:flex-row lg:gap-8">
        <aside className="shrink-0 pt-6 lg:sticky lg:top-16 lg:h-[calc(100dvh-4rem)] lg:w-56 lg:pt-8">
          <p className="mb-3 hidden items-center gap-2 px-3 text-xs font-semibold tracking-wide text-muted-fg uppercase lg:flex">
            <Shield className="size-3.5" /> Administrace
          </p>
          <AdminNav pendingClaims={pendingClaims} pendingPayouts={pendingPayouts} newSuggestions={newSuggestions} />
        </aside>
        <div className="min-w-0 flex-1 lg:py-8">{children}</div>
      </div>
    </>
  );
}
