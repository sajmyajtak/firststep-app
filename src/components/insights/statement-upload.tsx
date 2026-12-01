"use client";

import { FileUp, FlaskConical, Loader2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useTransition } from "react";
import { toast } from "sonner";
import { deleteStatementAction, importDemoStatementAction, importStatementAction } from "@/actions/insights";
import { Button } from "@/components/ui/button";

export function StatementUpload({ hasData, variant = "full" }: { hasData: boolean; variant?: "full" | "compact" }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [pending, start] = useTransition();

  const done = (res: { error?: string; imported?: number; tips?: number }) => {
    if (res.error) {
      if (res.error === "auth") router.push("/login?next=/propojit");
      else toast.error(res.error);
      return;
    }
    toast.success(`Načteno ${res.imported} plateb · ${res.tips} tipů pro tebe`);
    router.refresh();
  };

  return (
    <div className="flex flex-wrap gap-2">
      <input
        ref={input}
        type="file"
        accept=".csv,text/csv,text/plain"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          start(async () => {
            const buf = await file.arrayBuffer();
            // Czech bank exports are UTF-8 or Windows-1250
            let text = new TextDecoder("utf-8").decode(buf);
            if (text.includes("�")) text = new TextDecoder("windows-1250").decode(buf);
            done(await importStatementAction(text));
          });
        }}
      />
      <Button onClick={() => input.current?.click()} disabled={pending} size={variant === "full" ? "lg" : "md"}>
        {pending ? <Loader2 className="animate-spin" /> : <FileUp />} {hasData ? "Nahrát nový výpis" : "Nahrát výpis (CSV)"}
      </Button>
      <Button
        variant="outline"
        size={variant === "full" ? "lg" : "md"}
        disabled={pending}
        onClick={() => start(async () => done(await importDemoStatementAction()))}
      >
        <FlaskConical /> Vyzkoušet na ukázkových datech
      </Button>
      {hasData && (
        <Button
          variant="danger-ghost"
          size={variant === "full" ? "lg" : "md"}
          disabled={pending}
          onClick={() =>
            start(async () => {
              await deleteStatementAction();
              toast.success("Platby smazány");
              router.refresh();
            })
          }
        >
          <Trash2 /> Smazat data
        </Button>
      )}
    </div>
  );
}
