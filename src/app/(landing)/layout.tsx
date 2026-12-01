import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

export default function LandingLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SiteHeader tone="night" />
      <main>{children}</main>
      <SiteFooter />
    </>
  );
}
