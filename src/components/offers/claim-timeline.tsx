import { Check, X } from "lucide-react";
import type { ClaimStatus } from "@/lib/db/schema";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export function ClaimTimeline({
  status,
  startedAt,
  submittedAt,
  decidedAt,
  confirmDays,
}: {
  status: ClaimStatus | null;
  startedAt?: Date | null;
  submittedAt?: Date | null;
  decidedAt?: Date | null;
  confirmDays: number;
}) {
  const order: Record<ClaimStatus, number> = { started: 1, submitted: 2, approved: 4, rejected: 3 };
  const reached = status ? order[status] : 0;
  const steps = [
    { title: "Začni u partnera", sub: startedAt ? formatDate(startedAt) : "Klikni na tlačítko a splň podmínky" },
    { title: "Potvrď splnění", sub: submittedAt ? formatDate(submittedAt) : "Dej nám vědět, že máš hotovo" },
    {
      title: status === "rejected" ? "Ověření se nezdařilo" : "Ověření partnerem",
      sub:
        status === "rejected" && decidedAt
          ? formatDate(decidedAt)
          : `Obvykle do ${confirmDays} ${confirmDays === 1 ? "dne" : "dnů"}`,
    },
    { title: "Peníze v peněžence", sub: status === "approved" && decidedAt ? formatDate(decidedAt) : "A pak rovnou na účet" },
  ];

  return (
    <ol className="relative flex flex-col gap-5">
      {steps.map((s, i) => {
        const n = i + 1;
        const failed = status === "rejected" && n === 3;
        const done = !failed && (reached > n || (status === "approved" && n <= 4) || (reached === n && n !== 3));
        const current = !done && !failed && status !== "rejected" && reached + 1 === n;
        return (
          <li key={s.title} className="relative flex gap-3.5">
            {i < steps.length - 1 && (
              <span
                className={cn(
                  "absolute top-8 bottom-[-14px] left-[13px] w-0.5 rounded-full",
                  done ? "bg-brand" : "bg-border",
                )}
              />
            )}
            <span
              className={cn(
                "relative z-10 grid size-7 shrink-0 place-items-center rounded-full border-2 text-xs font-semibold",
                done && "border-brand bg-brand text-brand-fg",
                failed && "border-danger bg-danger text-white",
                current && "border-brand bg-card text-brand",
                !done && !failed && !current && "border-border bg-card text-muted-fg",
              )}
            >
              {done ? <Check className="size-3.5" /> : failed ? <X className="size-3.5" /> : n}
            </span>
            <div className="pt-0.5">
              <p className={cn("text-sm font-medium", !done && !current && !failed && "text-muted-fg")}>{s.title}</p>
              <p className="text-xs text-muted-fg">{s.sub}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
