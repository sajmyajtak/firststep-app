"use client";

import { Check, Gift, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { claimDailyAction } from "@/actions/wallet";
import { cn } from "@/lib/utils";

const fmt = (m: number) =>
  new Intl.NumberFormat("cs-CZ", { style: "currency", currency: "CZK", maximumFractionDigits: 0 }).format(m / 100);

export function DailyBonus({
  claimedToday,
  currentStreak,
  nextStreak,
  nextAmount,
  schedule,
}: {
  claimedToday: boolean;
  currentStreak: number;
  nextStreak: number;
  nextAmount: number;
  schedule: number[];
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [justClaimed, setJustClaimed] = useState(false);
  const claimed = claimedToday || justClaimed;
  // position inside the 7-day cycle
  const streak = claimed ? (justClaimed ? nextStreak : currentStreak) : currentStreak;
  const inCycle = streak === 0 ? 0 : ((streak - 1) % schedule.length) + 1;
  // a finished 7-day cycle starts over on the next claim
  const filled = !claimed && inCycle === schedule.length ? 0 : inCycle;

  return (
    <div className="relative overflow-hidden rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-soft)] sm:p-6">
      <div className="pointer-events-none absolute -top-16 -right-16 size-44 rounded-full bg-[oklch(0.8_0.18_128)] opacity-20 blur-3xl" />
      <div className="relative flex items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 font-semibold">
            <Gift className="size-5 text-brand" /> Denní bonus
          </p>
          <p className="mt-1 text-sm text-muted-fg">
            {claimed
              ? `Série ${streak} ${streak === 1 ? "den" : streak < 5 ? "dny" : "dní"} 🔥 Vrať se zítra.`
              : currentStreak > 0
                ? `Máš sérii ${currentStreak} ${currentStreak === 1 ? "den" : currentStreak < 5 ? "dny" : "dní"}. Nepřeruš ji!`
                : "Otevři aplikaci každý den a bonus poroste."}
          </p>
        </div>
      </div>
      <div className="relative mt-5 grid grid-cols-7 gap-1.5">
        {schedule.map((amount, i) => {
          const done = i < filled;
          const isNext = !claimed && i === filled;
          return (
            <div
              key={i}
              className={cn(
                "flex flex-col items-center gap-1 rounded-xl border px-0.5 py-2 text-center transition-colors",
                done ? "border-transparent bg-night text-on-night" : "border-border bg-bg",
                isNext && "border-brand ring-2 ring-[color-mix(in_oklch,var(--brand)_25%,transparent)]",
                i === schedule.length - 1 && !done && "bg-[color-mix(in_oklch,oklch(0.8_0.18_128)_18%,var(--bg))]",
              )}
            >
              <span className={cn("text-[10px] font-medium", done ? "opacity-80" : "text-muted-fg")}>{i + 1}. den</span>
              {done ? <Check className="size-4" /> : <span className="text-xs font-semibold tabular-nums">{fmt(amount)}</span>}
            </div>
          );
        })}
      </div>
      <button
        type="button"
        disabled={claimed || pending}
        onClick={() =>
          start(async () => {
            const res = await claimDailyAction();
            if ("error" in res && res.error) {
              if (res.error === "auth") router.push("/login");
              else toast.error(res.error);
              return;
            }
            setJustClaimed(true);
            toast.success(`+${fmt(res.amount ?? nextAmount)} do peněženky 🎉`);
            router.refresh();
          })
        }
        className={cn(
          "relative mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-full text-sm font-semibold transition-all active:scale-[0.98]",
          claimed ? "bg-muted text-muted-fg" : "bg-action text-action-fg hover:brightness-105",
        )}
      >
        {pending && <Loader2 className="size-4 animate-spin" />}
        {claimed ? "Dnes vyzvednuto ✓" : `Vyzvednout ${fmt(nextAmount)}`}
      </button>
    </div>
  );
}
