"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { ACCENT_COLORS } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function ColorPicker({ name, defaultValue, onChange }: { name: string; defaultValue: string; onChange?: (c: string) => void }) {
  const [value, setValue] = useState(defaultValue);
  const set = (c: string) => {
    setValue(c);
    onChange?.(c);
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      <input type="hidden" name={name} value={value} />
      {ACCENT_COLORS.map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => set(c)}
          aria-label={`Barva ${c}`}
          aria-pressed={value === c}
          className={cn(
            "grid size-9 place-items-center rounded-full ring-offset-2 ring-offset-card transition-transform hover:scale-110",
            value === c && "ring-2 ring-fg",
          )}
          style={{ background: c }}
        >
          {value === c && <Check className="size-4 text-white" />}
        </button>
      ))}
      <label className="relative grid size-9 cursor-pointer place-items-center overflow-hidden rounded-full border border-dashed border-border text-xs text-muted-fg" title="Vlastní barva">
        +
        <input
          type="color"
          value={value}
          onChange={(e) => set(e.target.value)}
          className="absolute inset-0 cursor-pointer opacity-0"
        />
      </label>
    </div>
  );
}
