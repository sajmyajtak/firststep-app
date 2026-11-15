"use client";

import { useState } from "react";

const fmt = new Intl.NumberFormat("cs-CZ", { style: "currency", currency: "CZK", maximumFractionDigits: 0 });

export function EarningsCalculator({ feePercent }: { feePercent: number }) {
  const [members, setMembers] = useState(150);
  const [price, setPrice] = useState(149);
  const gross = members * price;
  const net = Math.round(gross * (1 - feePercent / 100));

  return (
    <div className="grid gap-8 rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-lift)] sm:p-10 lg:grid-cols-2">
      <div className="flex flex-col gap-8">
        <div>
          <div className="mb-3 flex items-baseline justify-between">
            <label htmlFor="calc-members" className="text-sm font-medium">Počet členů</label>
            <span className="text-2xl font-semibold tabular-nums">{members}</span>
          </div>
          <input
            id="calc-members"
            type="range"
            min={10}
            max={2000}
            step={10}
            value={members}
            onChange={(e) => setMembers(Number(e.target.value))}
            className="w-full accent-[var(--brand)]"
          />
        </div>
        <div>
          <div className="mb-3 flex items-baseline justify-between">
            <label htmlFor="calc-price" className="text-sm font-medium">Průměrná cena členství</label>
            <span className="text-2xl font-semibold tabular-nums">{fmt.format(price)}</span>
          </div>
          <input
            id="calc-price"
            type="range"
            min={29}
            max={999}
            step={10}
            value={price}
            onChange={(e) => setPrice(Number(e.target.value))}
            className="w-full accent-[var(--brand)]"
          />
        </div>
        <p className="text-xs text-muted-fg">
          Výpočet zahrnuje poplatek platformy {feePercent} %. Žádné další měsíční platby za používání.
        </p>
      </div>
      <div className="relative flex flex-col justify-center overflow-hidden rounded-2xl bg-[#14111f] p-8 text-white">
        <div className="absolute -top-16 -right-16 size-56 rounded-full bg-[oklch(0.6_0.22_285)] opacity-50 blur-3xl" />
        <div className="absolute -bottom-20 -left-10 size-56 rounded-full bg-[oklch(0.66_0.24_340)] opacity-40 blur-3xl" />
        <p className="relative text-sm text-white/70">Tvůj měsíční příjem</p>
        <p className="relative mt-2 text-5xl font-semibold tracking-tight tabular-nums sm:text-6xl">{fmt.format(net)}</p>
        <p className="relative mt-3 text-sm text-white/60">
          to je {fmt.format(net * 12)} ročně — od lidí, kteří tvou práci opravdu chtějí.
        </p>
      </div>
    </div>
  );
}
