import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SiteHeader />
      <main className="min-h-[calc(100dvh-4rem)] pb-16">{children}</main>
      <SiteFooter />
    </>
  );
}
