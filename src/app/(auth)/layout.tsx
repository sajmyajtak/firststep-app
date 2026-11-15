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
      <div className="relative hidden overflow-hidden bg-[#0d2620] lg:block">
        <div className="absolute -top-32 -left-24 size-[480px] animate-float rounded-full bg-[oklch(0.7_0.16_162)] opacity-50 blur-3xl" />
        <div className="absolute right-[-120px] bottom-[-80px] size-[520px] animate-float rounded-full bg-[oklch(0.85_0.17_125)] opacity-30 blur-3xl [animation-delay:-3s]" />
        <div className="bg-grid absolute inset-0 opacity-20 [--fg:white]" />
        <div className="relative flex h-full flex-col justify-end gap-6 p-12 text-white">
          <div className="flex max-w-sm flex-col gap-3">
            {[
              { t: "Nový účet v bance", r: "+1 500 Kč" },
              { t: "Změna dodavatele energie", r: "+800 Kč" },
              { t: "Nový mobilní tarif", r: "+300 Kč" },
            ].map((o, i) => (
              <div
                key={o.t}
                className="flex animate-fade-up items-center justify-between rounded-2xl bg-white/10 px-4 py-3 backdrop-blur"
                style={{ animationDelay: `${i * 120}ms` }}
              >
                <span className="text-sm">{o.t}</span>
                <span className="font-semibold text-[oklch(0.88_0.17_125)]">{o.r}</span>
              </div>
            ))}
          </div>
          <p className="max-w-md text-3xl leading-tight font-semibold tracking-tight">
            Firmy platí za nové zákazníky. Tu odměnu teď dostaneš ty.
          </p>
        </div>
      </div>
    </div>
  );
}
