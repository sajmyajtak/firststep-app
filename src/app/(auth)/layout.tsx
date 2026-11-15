import { Logo } from "@/components/layout/logo";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="relative grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col px-4 py-6 sm:px-10">
        <Logo />
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm animate-fade-up">{children}</div>
        </div>
      </div>
      <div className="relative hidden overflow-hidden bg-[#110f1a] lg:block">
        <div className="absolute -top-32 -left-24 size-[480px] animate-float rounded-full bg-[oklch(0.6_0.22_285)] opacity-60 blur-3xl" />
        <div className="absolute right-[-120px] bottom-[-80px] size-[520px] animate-float rounded-full bg-[oklch(0.66_0.24_340)] opacity-50 blur-3xl [animation-delay:-3s]" />
        <div className="absolute top-1/3 left-1/3 size-[300px] animate-float rounded-full bg-[oklch(0.78_0.16_60)] opacity-40 blur-3xl [animation-delay:-5s]" />
        <div className="bg-grid absolute inset-0 opacity-20 [--fg:white]" />
        <div className="relative flex h-full flex-col justify-end p-12 text-white">
          <blockquote className="max-w-md">
            <p className="text-3xl leading-tight font-semibold tracking-tight">
              „Díky 214 členům si můžu dovolit kreslit komiks na plný úvazek.“
            </p>
            <footer className="mt-5 flex items-center gap-3 text-sm text-white/70">
              <span className="grid size-10 place-items-center rounded-full bg-white/15 font-semibold text-white">
                AK
              </span>
              Anna Kovářová · ilustrátorka na FirstStep
            </footer>
          </blockquote>
        </div>
      </div>
    </div>
  );
}
