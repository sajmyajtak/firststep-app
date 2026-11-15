"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

export function CopyField({ value, label, className }: { value: string; label?: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className={cn("flex items-center gap-2 rounded-2xl border border-border bg-bg p-1.5 pl-4", className)}>
      <span className="min-w-0 flex-1 truncate font-mono text-sm" title={value}>
        {value}
      </span>
      <button
        type="button"
        onClick={async () => {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        }}
        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-fg px-3.5 text-sm font-medium text-bg transition-opacity hover:opacity-90"
      >
        {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
        {copied ? "Zkopírováno" : (label ?? "Kopírovat")}
      </button>
    </div>
  );
}
