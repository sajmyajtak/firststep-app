import { LayoutGrid, Lightbulb, MessageSquare, ShieldCheck, Users, Wallet } from "lucide-react";
import { LogoMark } from "@/components/layout/logo";

/** A drawn (not screenshotted) preview of the app's overview screen. */
export function PhoneMockup({ tips }: { tips: { title: string; sub: string; reward: string }[] }) {
  return (
    <div className="relative mx-auto w-[290px] rounded-[2.8rem] border-[7px] border-[#0b1f1c] bg-[#0b1f1c] shadow-[0_40px_80px_-20px_rgb(0_0_0/0.55)]">
      <div className="absolute top-2 left-1/2 z-10 h-6 w-24 -translate-x-1/2 rounded-full bg-[#0b1f1c]" />
      <div className="overflow-hidden rounded-[2.2rem] bg-[oklch(0.97_0.01_165)] text-[oklch(0.24_0.06_178)]">
        <div className="flex items-center justify-between px-6 pt-3 pb-1 text-[11px] font-semibold">
          <span>9:41</span>
          <span className="tracking-widest">•••</span>
        </div>
        <div className="px-4 pt-3 pb-4">
          <div className="flex items-center gap-2 rounded-2xl bg-white p-2.5 shadow-sm">
            <span className="grid size-8 place-items-center rounded-xl bg-[oklch(0.95_0.045_162)]">
              <Wallet className="size-4" />
            </span>
            <span className="text-[10px] leading-tight">
              Peněženka
              <br />
              <strong className="text-xs">1 284 Kč</strong>
            </span>
            <span className="ml-auto rounded-full bg-[oklch(0.89_0.18_132)] px-2 py-1 text-[10px] font-bold">Vybrat</span>
          </div>
          <p className="mt-4 text-2xl font-bold tracking-tight">Přehled</p>
          <div className="mt-3 rounded-2xl bg-[oklch(0.27_0.06_178)] p-3.5 text-white">
            <div className="flex items-center gap-2">
              <LogoMark className="size-6" />
              <span className="text-xs font-bold">Aktivuj peněženku</span>
            </div>
            <span className="mt-2 inline-block rounded-full bg-[oklch(0.89_0.18_132)] px-2 py-0.5 text-[10px] font-bold text-[oklch(0.24_0.06_178)]">
              +50 Kč odměna
            </span>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-1 rounded-full bg-white p-1 text-center text-[10px] font-bold">
            <span className="rounded-full bg-[oklch(0.95_0.045_162)] py-1.5">Ušetřit</span>
            <span className="py-1.5">Chránit se</span>
            <span className="py-1.5">Vydělat</span>
          </div>
          <div className="mt-3 flex flex-col gap-2">
            {tips.slice(0, 2).map((t, i) => (
              <div key={t.title} className="flex gap-2.5 rounded-2xl bg-white p-3 shadow-sm">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[oklch(0.95_0.045_162)]">
                  {i === 0 ? <Lightbulb className="size-3.5" /> : <ShieldCheck className="size-3.5" />}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[11px] font-bold">{t.title}</span>
                  <span className="line-clamp-1 block text-[10px] opacity-70">{t.sub}</span>
                  <span className="mt-1 inline-block rounded-full bg-[oklch(0.89_0.18_132)] px-1.5 py-0.5 text-[9px] font-bold">{t.reward}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-3 border-t border-black/5 bg-white py-2 text-center text-[9px] font-semibold">
          <span className="flex flex-col items-center gap-0.5">
            <LayoutGrid className="size-4" />
            Přehled
          </span>
          <span className="flex flex-col items-center gap-0.5 opacity-60">
            <MessageSquare className="size-4" />
            Zprávy
          </span>
          <span className="flex flex-col items-center gap-0.5 opacity-60">
            <Users className="size-4" />
            Pozvánky
          </span>
        </div>
      </div>
    </div>
  );
}
