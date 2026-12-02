"use client";

import { ExternalLink, Flag, Loader2, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { getCommunityCodeAction, reportCodeAction } from "@/actions/referrals";
import { CopyField } from "@/components/common/copy-field";
import { Button } from "@/components/ui/button";

type Code = { id: string; code: string | null; url: string | null };

/** Hands out a referral code shared by another user, in fair rotation. */
export function CommunityCode({ offerId, initial, available, loggedIn }: { offerId: string; initial: Code | null; available: number; loggedIn: boolean }) {
  const router = useRouter();
  const [code, setCode] = useState<Code | null>(initial);
  const [pending, start] = useTransition();

  if (!code) {
    return (
      <div className="rounded-2xl border border-dashed border-border p-4">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <Users className="size-4 text-brand" /> Kódy od komunity
        </p>
        <p className="mt-1 text-xs text-muted-fg">
          {available > 0
            ? `${available} ${available === 1 ? "člověk sdílí" : available < 5 ? "lidé sdílí" : "lidí sdílí"} svůj doporučovací kód. Dostaneš jeden z nich.`
            : "Zatím tu nikdo kód nesdílí. Buď první, kdo ho přidá."}
        </p>
        {available > 0 && (
          <Button
            size="sm"
            variant="outline"
            className="mt-3"
            disabled={pending}
            onClick={() => {
              if (!loggedIn) return router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
              start(async () => {
                const res = await getCommunityCodeAction(offerId);
                if ("code" in res && res.code) setCode(res.code);
                else if (res.error) toast.error(res.error);
              });
            }}
          >
            {pending && <Loader2 className="animate-spin" />} Ukázat kód od komunity
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-bg p-4">
      <p className="flex items-center gap-2 text-sm font-semibold">
        <Users className="size-4 text-brand" /> Kód od člena komunity
      </p>
      <div className="mt-3 flex flex-col gap-2">
        {code.code && <CopyField value={code.code} label="Kopírovat kód" />}
        {code.url && (
          <a href={code.url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
            Otevřít doporučovací odkaz <ExternalLink className="size-3.5" />
          </a>
        )}
      </div>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const res = await reportCodeAction(offerId);
            if ("code" in res && res.code) {
              setCode(res.code);
              toast.success("Díky, tady je jiný kód");
            } else {
              setCode(null);
              toast.info(res.error ?? "Díky za nahlášení");
            }
          })
        }
        className="mt-3 inline-flex items-center gap-1 text-xs text-muted-fg hover:text-danger"
      >
        <Flag className="size-3" /> Kód nefunguje
      </button>
    </div>
  );
}
