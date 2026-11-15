import { CheckCircle2, Clock, Hourglass, PlayCircle, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { ClaimStatus } from "@/lib/db/schema";

export const CLAIM_STATUS: Record<ClaimStatus, { label: string; variant: "brand" | "warning" | "success" | "danger"; icon: typeof Clock }> = {
  started: { label: "Rozpracováno", variant: "brand", icon: PlayCircle },
  submitted: { label: "Čeká na ověření", variant: "warning", icon: Hourglass },
  approved: { label: "Vyplaceno", variant: "success", icon: CheckCircle2 },
  rejected: { label: "Zamítnuto", variant: "danger", icon: XCircle },
};

export function ClaimStatusBadge({ status, className }: { status: ClaimStatus; className?: string }) {
  const s = CLAIM_STATUS[status];
  return (
    <Badge variant={s.variant} className={className}>
      <s.icon /> {s.label}
    </Badge>
  );
}
